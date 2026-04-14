import json
from collections import Counter

t = json.load(open('templates.json', encoding='utf-8'))
print('Total numerik:', len(t['numeric']))
print('Total konseptual:', len(t['conceptual']))
print()

topics = Counter(x['subject'] + '|' + x['topic'] for x in t['numeric'])
print('Per topic:')
for k,v in sorted(topics.items()):
    print(f'  {k}: {v} template')

print()

concepts = Counter(x['subject'] + '|' + x['topic'] + '|' + x['concept'] for x in t['numeric'])
print('Per concept:')
for k,v in sorted(concepts.items()):
    print(f'  {k}: {v}x')
