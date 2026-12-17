# Builds art/prompts/scenes-NN.json from /tmp/scenes.json (dumped from the story data).
import json, sys
d = json.load(open('/tmp/scenes.json'))
style = json.load(open('art/prompts/crew-01.json'))['style']
style['scene'] += ' Full-bleed image to every edge: no black letterbox bars, no frame, no panel borders.'
MOTIF = {
 'dock': 'a space station dock with a ship in its cradle', 'hall': 'the interior of a large hall or institution',
 'wreck': 'drifting wreckage of ships in space', 'memorial': 'a quiet memorial place with personal keepsakes',
 'signal': 'a mysterious repeating signal in space, visualised as faint rings of light', 'crystal': 'pale glowing alien crystal structures',
 'tower': 'a lone silent beacon tower on a barren world', 'battle': 'a tense space combat moment between ships',
 'horizon': 'a planetary surface horizon', 'ring': 'a huge ancient ring-shaped alien structure', 'echo': 'the source of the mysterious signal, awe-inspiring',
 'deep': 'deep space far from home: nebulae, star clusters or exotic stellar remnants', 'bell': 'a great bell in an icy settlement',
}
items = []
for s in d:
    if s['id'] == 'prologue': continue
    m = (s.get('look') or {}).get('m', '')
    hint = MOTIF.get(m, '')
    prompt = (f"Illustrate this moment from the game's story. The story text is in Korean: understand it, but do NOT draw any of its words. "
              f"Scene title: {s['title']}. Location id: {s.get('at') or 'unknown'}.\n"
              + (f"Visual motif: {hint}.\n" if hint else '')
              + f"Story text:\n{s['text']}\n"
              "Show the setting and mood of this moment; characters appear as small or partly turned figures rather than close-up faces.")
    items.append({'id': 'scene_' + s['id'], 'kind': 'scene', 'aspect': '21:9', 'prompt': prompt})
start, end, batch = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
out = {'batch': batch, 'mode': 'batch', 'models': ['gemini-3.1-flash-image'], 'fallback': False,
       'sizes': {'portrait': '512', 'scene': '1K'}, 'style': style, 'items': items[start:end]}
f = f'art/prompts/{batch}.json'
json.dump(out, open(f, 'w'), ensure_ascii=False, indent=2); open(f, 'a').write('\n')
print(batch, len(out['items']), 'of', len(items))
