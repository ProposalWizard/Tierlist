# Prints the Higgsfield generate_audio_batch requests for every VO line (one request per line, ~0.46 credit each).
# The spoken text is lines.json "say" with numbers written as words (ElevenLabs reads digits less reliably).
import json,os
D=os.path.dirname(os.path.abspath(__file__)); V=json.load(open(D+"/voice.json")); L=json.load(open(D+"/lines.json"))
print(json.dumps({"requests":[{"index":i,"params":{"model":V["model"],"prompt":l["id"],"use_unlim":False,
  "dialogue":[{"text":l["say"],"voice_type":V["voice_type"],"voice_id":V["voice_id"]}]}} for i,l in enumerate(L)]},indent=1))
