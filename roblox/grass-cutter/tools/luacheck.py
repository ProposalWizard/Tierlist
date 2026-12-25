#!/usr/bin/env python3
"""A small Lua/Luau syntax and scope checker, written for this project.

Why: the cloud sandbox can't install a Lua runtime, so this is how the game's
scripts get checked before anyone opens Studio. It parses every file with a
full Lua 5.1 grammar (plus the Luau bits we use: //, +=, continue, compound
ops) and reports:
  * syntax errors, with line numbers
  * names read or written that are not a local in scope and not a known
    Roblox/Luau global (a typo, or a local used above where it is declared:
    in Lua that silently reads a nil global)
  * locals declared twice in the same scope (shadowing by accident)

Usage:  python3 tools/luacheck.py src/*.lua
Exit code 1 if anything is found.
"""
import re
import sys

GLOBALS = set("""
game workspace script plugin shared _G Instance Vector3 Vector2 CFrame Color3 UDim UDim2 Enum task math string table
os print warn pairs ipairs tostring tonumber type typeof require pcall xpcall error Random NumberRange NumberSequence
NumberSequenceKeypoint ColorSequence ColorSequenceKeypoint TweenInfo RaycastParams OverlapParams tick time select
unpack next setmetatable getmetatable rawget rawset rawequal coroutine utf8 bit32 debug DateTime BrickColor Ray
Region3 Rect PhysicalProperties assert newproxy Font Faces Axes PathWaypoint delay spawn wait elapsedTime gcinfo
buffer vector SharedTable
""".split())

KEYWORDS = set("and break do else elseif end false for function if in local nil not or repeat return then true until while continue".split())


class Tok:
    __slots__ = ("kind", "val", "line")

    def __init__(self, kind, val, line):
        self.kind, self.val, self.line = kind, val, line

    def __repr__(self):
        return f"{self.kind}:{self.val}@{self.line}"


def lex(src):
    toks = []
    i, line, n = 0, 1, len(src)
    ops = ["...", "..=", "//=", "==", "~=", "<=", ">=", "..", "//", "::", "+=", "-=", "*=", "/=", "%=", "^=",
           "+", "-", "*", "/", "%", "^", "#", "<", ">", "=", "(", ")", "{", "}", "[", "]", ";", ":", ",", "."]
    while i < n:
        c = src[i]
        if c == "\n":
            line += 1
            i += 1
            continue
        if c in " \t\r":
            i += 1
            continue
        if src.startswith("--", i):
            m = re.match(r"--\[(=*)\[", src[i:])
            if m:
                close = "]" + m.group(1) + "]"
                j = src.find(close, i)
                if j < 0:
                    raise SyntaxError(f"line {line}: unfinished long comment")
                line += src.count("\n", i, j)
                i = j + len(close)
            else:
                j = src.find("\n", i)
                i = n if j < 0 else j
            continue
        m = re.match(r"\[(=*)\[", src[i:])
        if m:
            close = "]" + m.group(1) + "]"
            j = src.find(close, i)
            if j < 0:
                raise SyntaxError(f"line {line}: unfinished long string")
            toks.append(Tok("str", src[i:j + len(close)], line))
            line += src.count("\n", i, j)
            i = j + len(close)
            continue
        if c in "\"'":
            j = i + 1
            while j < n and src[j] != c:
                if src[j] == "\\":
                    j += 1
                elif src[j] == "\n":
                    raise SyntaxError(f"line {line}: unfinished string")
                j += 1
            if j >= n:
                raise SyntaxError(f"line {line}: unfinished string")
            toks.append(Tok("str", src[i:j + 1], line))
            i = j + 1
            continue
        if c == "`":
            raise SyntaxError(f"line {line}: backtick strings not supported by this checker")
        m = re.match(r"0[xX][0-9a-fA-F_]+|(\d[\d_]*\.?[\d_]*|\.\d[\d_]*)([eE][+-]?\d+)?", src[i:])
        if m and m.group(0):
            toks.append(Tok("num", m.group(0), line))
            i += len(m.group(0))
            continue
        m = re.match(r"[A-Za-z_][A-Za-z0-9_]*", src[i:])
        if m:
            w = m.group(0)
            toks.append(Tok("kw" if w in KEYWORDS else "name", w, line))
            i += len(w)
            continue
        for op in ops:
            if src.startswith(op, i):
                toks.append(Tok("op", op, line))
                i += len(op)
                break
        else:
            raise SyntaxError(f"line {line}: unexpected character {c!r}")
    toks.append(Tok("eof", "<eof>", line))
    return toks


BINPRI = {
    "or": (1, 1), "and": (2, 2),
    "<": (3, 3), ">": (3, 3), "<=": (3, 3), ">=": (3, 3), "~=": (3, 3), "==": (3, 3),
    "..": (5, 4),  # right assoc
    "+": (6, 6), "-": (6, 6),
    "*": (7, 7), "/": (7, 7), "//": (7, 7), "%": (7, 7),
    "^": (10, 9),  # right assoc
}
UNARY_PRI = 8


class Checker:
    def __init__(self, toks, fname):
        self.t, self.p, self.fname = toks, 0, fname
        self.scopes = [dict()]
        self.problems = []
        self.loop_depth = 0

    # ---- token helpers
    def peek(self, k=0):
        return self.t[self.p + k]

    def check(self, val):
        tk = self.peek()
        return tk.val == val and tk.kind in ("op", "kw")

    def accept(self, val):
        if self.check(val):
            self.p += 1
            return True
        return False

    def expect(self, val, opener=None):
        if not self.accept(val):
            tk = self.peek()
            extra = f" (to close '{opener[0]}' at line {opener[1]})" if opener else ""
            raise SyntaxError(f"line {tk.line}: expected '{val}' near '{tk.val}'{extra}")

    def name(self):
        tk = self.peek()
        if tk.kind != "name":
            raise SyntaxError(f"line {tk.line}: expected a name near '{tk.val}'")
        self.p += 1
        return tk

    # ---- scopes
    def push(self):
        self.scopes.append(dict())

    def pop(self):
        self.scopes.pop()

    def declare(self, tk):
        sc = self.scopes[-1]
        if tk.val in sc and tk.val != "_" and not tk.val.startswith("_"):
            self.problems.append(f"{self.fname}:{tk.line}: local '{tk.val}' declared twice in one scope (first at line {sc[tk.val]})")
        sc[tk.val] = tk.line

    def use(self, tk):
        for sc in reversed(self.scopes):
            if tk.val in sc:
                return
        if tk.val not in GLOBALS:
            self.problems.append(f"{self.fname}:{tk.line}: '{tk.val}' is not a local in scope here (typo, or used above its 'local' line)")

    # ---- grammar
    def block_ends(self):
        tk = self.peek()
        return tk.kind == "eof" or (tk.kind == "kw" and tk.val in ("end", "else", "elseif", "until"))

    def block(self):
        while not self.block_ends():
            if self.check("return"):
                self.p += 1
                if not self.block_ends() and not self.check(";"):
                    self.explist()
                self.accept(";")
                if not self.block_ends():
                    raise SyntaxError(f"line {self.peek().line}: code after 'return'")
                return
            self.statement()

    def statement(self):
        tk = self.peek()
        line = tk.line
        if self.accept(";"):
            return
        if tk.kind == "kw":
            v = tk.val
            if v == "if":
                self.p += 1
                self.expr(); self.expect("then")
                self.push(); self.block(); self.pop()
                while self.accept("elseif"):
                    self.expr(); self.expect("then")
                    self.push(); self.block(); self.pop()
                if self.accept("else"):
                    self.push(); self.block(); self.pop()
                self.expect("end", ("if", line))
                return
            if v == "while":
                self.p += 1
                self.expr(); self.expect("do")
                self.loop_depth += 1
                self.push(); self.block(); self.pop()
                self.loop_depth -= 1
                self.expect("end", ("while", line))
                return
            if v == "do":
                self.p += 1
                self.push(); self.block(); self.pop()
                self.expect("end", ("do", line))
                return
            if v == "for":
                self.p += 1
                n1 = self.name()
                if self.accept("="):
                    self.expr(); self.expect(",")
                    self.expr()
                    if self.accept(","):
                        self.expr()
                    names = [n1]
                else:
                    names = [n1]
                    while self.accept(","):
                        names.append(self.name())
                    self.expect("in")
                    self.explist()
                self.expect("do")
                self.push()
                for nm in names:
                    self.declare(nm)
                self.loop_depth += 1
                self.block()
                self.loop_depth -= 1
                self.pop()
                self.expect("end", ("for", line))
                return
            if v == "repeat":
                self.p += 1
                self.push()
                self.loop_depth += 1
                self.block()
                self.loop_depth -= 1
                self.expect("until", ("repeat", line))
                self.expr()
                self.pop()
                return
            if v == "function":
                self.p += 1
                first = self.name()
                self.use(first)
                is_method = False
                while self.check(".") or self.check(":"):
                    is_method = self.peek().val == ":"
                    self.p += 1
                    self.name()
                    if is_method:
                        break
                self.funcbody(line, is_method)
                return
            if v == "local":
                self.p += 1
                if self.accept("function"):
                    nm = self.name()
                    self.declare(nm)
                    self.funcbody(line, False)
                    return
                names = [self.name()]
                self.attrib()
                while self.accept(","):
                    names.append(self.name())
                    self.attrib()
                if self.accept("="):
                    self.explist()
                for nm in names:
                    self.declare(nm)
                return
            if v == "break" or v == "continue":
                if self.loop_depth == 0:
                    raise SyntaxError(f"line {line}: '{v}' outside a loop")
                self.p += 1
                return
            if v == "return":
                raise SyntaxError(f"line {line}: unexpected return")
        # expression statement: call or assignment
        targets = [self.suffixedexp()]
        while self.accept(","):
            targets.append(self.suffixedexp())
        tk = self.peek()
        if tk.kind == "op" and tk.val in ("=", "+=", "-=", "*=", "/=", "//=", "%=", "^=", "..="):
            self.p += 1
            self.explist()
        elif len(targets) > 1 or not self.last_was_call:
            raise SyntaxError(f"line {line}: this line does nothing (expected '=' or a function call) near '{tk.val}'")

    def attrib(self):
        if self.accept("<"):
            self.name()
            self.expect(">")
        if self.accept(":"):
            self.typeann()

    def typeann(self):
        # minimal: a name, optionally dotted, optional ?
        self.name()
        while self.accept("."):
            self.name()
        self.accept("?")

    def funcbody(self, line, is_method):
        self.expect("(")
        self.push()
        if is_method:
            self.scopes[-1]["self"] = line
        if not self.check(")"):
            while True:
                if self.accept("..."):
                    self.scopes[-1]["..."] = line
                    break
                self.declare(self.name())
                if not self.accept(","):
                    break
        self.expect(")")
        saved = self.loop_depth
        self.loop_depth = 0
        self.block()
        self.loop_depth = saved
        self.pop()
        self.expect("end", ("function", line))

    def explist(self):
        self.expr()
        while self.accept(","):
            self.expr()

    def primaryexp(self):
        tk = self.peek()
        if tk.kind == "name":
            self.p += 1
            self.use(tk)
            return
        if self.accept("("):
            self.expr()
            self.expect(")", ("(", tk.line))
            return
        raise SyntaxError(f"line {tk.line}: unexpected '{tk.val}'")

    def suffixedexp(self):
        self.primaryexp()
        self.last_was_call = False
        while True:
            tk = self.peek()
            if self.accept("."):
                self.name()
                self.last_was_call = False
            elif self.accept("["):
                self.expr()
                self.expect("]", ("[", tk.line))
                self.last_was_call = False
            elif self.accept(":"):
                self.name()
                self.args()
                self.last_was_call = True
            elif tk.kind == "str" or self.check("(") or self.check("{"):
                if self.check("(") and tk.line != self.t[self.p - 1].line:
                    raise SyntaxError(f"line {tk.line}: ambiguous call: '(' starts a new line")
                self.args()
                self.last_was_call = True
            else:
                return

    def args(self):
        tk = self.peek()
        if tk.kind == "str":
            self.p += 1
        elif self.check("{"):
            self.table()
        else:
            self.expect("(")
            if not self.check(")"):
                self.explist()
            self.expect(")", ("(", tk.line))

    def table(self):
        open_tk = self.peek()
        self.expect("{")
        while not self.check("}"):
            if self.check("["):
                self.p += 1
                self.expr()
                self.expect("]")
                self.expect("=")
                self.expr()
            elif self.peek().kind == "name" and self.peek(1).val == "=" and self.peek(1).kind == "op":
                self.p += 2
                self.expr()
            else:
                self.expr()
            if not (self.accept(",") or self.accept(";")):
                break
        self.expect("}", ("{", open_tk.line))

    def simpleexp(self):
        tk = self.peek()
        if tk.kind in ("num", "str"):
            self.p += 1
        elif tk.kind == "kw" and tk.val in ("nil", "true", "false"):
            self.p += 1
        elif self.check("..."):
            self.p += 1
        elif self.check("{"):
            self.table()
        elif tk.kind == "kw" and tk.val == "function":
            self.p += 1
            self.funcbody(tk.line, False)
        elif tk.kind == "kw" and tk.val == "if":
            # Luau if-expression
            self.p += 1
            self.expr(); self.expect("then"); self.expr()
            while self.accept("elseif"):
                self.expr(); self.expect("then"); self.expr()
            self.expect("else"); self.expr()
        else:
            self.suffixedexp()

    def expr(self, limit=0):
        tk = self.peek()
        if (tk.kind == "kw" and tk.val == "not") or (tk.kind == "op" and tk.val in ("-", "#")):
            self.p += 1
            self.expr(UNARY_PRI)
        else:
            self.simpleexp()
        while True:
            tk = self.peek()
            op = tk.val if tk.kind in ("op", "kw") else None
            if op in BINPRI and BINPRI[op][0] > limit:
                self.p += 1
                self.expr(BINPRI[op][1])
            else:
                return

    def run(self):
        self.last_was_call = False
        self.block()
        if self.peek().kind != "eof":
            tk = self.peek()
            raise SyntaxError(f"line {tk.line}: unexpected '{tk.val}' (an extra 'end'?)")


def check_file(path):
    src = open(path, encoding="utf-8").read()
    try:
        toks = lex(src)
        c = Checker(toks, path)
        c.run()
        return c.problems
    except SyntaxError as e:
        return [f"{path}: SYNTAX {e}"]


def main(paths):
    bad = 0
    for p in paths:
        probs = check_file(p)
        for pr in probs:
            print(pr)
        bad += len(probs)
        if not probs:
            print(f"{p}: ok")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
