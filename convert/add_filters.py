import re

with open('/var/www/pwa/Evolutie2.html', 'r', encoding='utf-8') as f:
    html = f.read()

era_to_filter = {
    'ontstaan van leven': 'bio',
    'atmosfeer / geochemie': 'geo',
    'complexiteit': 'bio',
    'voortplanting': 'bio',
    'diversificatie': 'bio',
    'platentektoniek': 'geo',
    'massa-extinctie': 'geo',
    'geslacht Homo': 'human',
    'vondst': 'arch',
    'vondst Nederland': 'arch',
    'ijstijd-cyclus': 'geo',
    'hersenevolutie': 'human',
    'afsplitsing': 'human',
    'ijstijd': 'geo',
    'interglaciaal': 'geo',
    'mensheid': 'human',
    'Denisova-mens': 'human',
    'vulkanisme': 'geo',
    'migratie': 'human',
    'kunst': 'arch',
    'koudepiek': 'geo',
    'zeespiegel': 'geo',
    'Gulf Oasis': 'arch',
    'einde ijstijd': 'geo',
    'landbouw': 'human',
    'Mesopotamië': 'human',
}

def add_filter(match):
    side = match.group(1)
    rest = match.group(2)
    era = match.group(3).strip()
    filt = era_to_filter.get(era, 'bio')
    return f'<div class="entry {filt} side-{side}">{rest}<span class="era-tag tag-{"bio"}">{era}</span>'

# Match entry div up to the era-tag span, capturing side, middle, era-tag text
pattern = re.compile(
    r'<div class="entry side-(left|right)">(.*?)<span class="era-tag tag-(\w+)">([^<]+)</span>',
    re.DOTALL
)

def repl(m):
    side = m.group(1)
    middle = m.group(2)
    tag_cls = m.group(3)
    era = m.group(4).strip()
    filt = era_to_filter.get(era, 'bio')
    return f'<div class="entry {filt} side-{side}">{middle}<span class="era-tag tag-{tag_cls}">{era}</span>'

new_html = pattern.sub(repl, html)

with open('/var/www/pwa/Evolutie2.html', 'w', encoding='utf-8') as f:
    f.write(new_html)

# Count
counts = {'bio': 0, 'geo': 0, 'human': 0, 'arch': 0}
for m in re.finditer(r'class="entry (\w+) side-', new_html):
    counts[m.group(1)] = counts.get(m.group(1), 0) + 1
print('Filter counts:', counts)
print('Total entries with filter:', sum(counts.values()))
