import json

d = json.load(open('.tayang/layers.json', encoding='utf-8'))
caps = d['captions']
out = [
    '// Caption chunks for the picture, straight from .tayang/layers.json (the same data Tayang shows as layers).',
    'export type Cap = { a: number; b: number; text: string };',
    'export const CAPS: Cap[] = [',
]
for c in caps:
    out.append('  { a: %d, b: %d, text: %s },' % (round(c['start'] * 30), round(c['end'] * 30), json.dumps(c['text'], ensure_ascii=False)))
out.append('];')
open('src/videos/invisible/captions.ts', 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print(len(caps), 'captions written')
