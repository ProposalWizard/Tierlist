import sys,json,dress
print(dress.look(sys.argv[1],**json.loads(sys.argv[2])))
