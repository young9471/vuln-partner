import json, re

seed_path = r"D:\CC-PR\Vuln_partner\app\db\seed.ts"
with open(seed_path, "r", encoding="utf-8") as f:
    content = f.read()

mapping = {
    1: "stack_overflow",
    2: "format_string",
    5: "rop_chain",
    4: "uaf",
    10: "double_free",
}

for atom_id, anim_key in mapping.items():
    json_path = rf"D:\CC-PR\Vuln_partner\app\db\anim_{anim_key}.json"
    with open(json_path, "r", encoding="utf-8") as f:
        anim_json = f.read()
    
    # Find the atom object with this id
    pattern = r'(\{\s*id:\s*' + str(atom_id) + r',.*?\})'
    match = re.search(pattern, content, re.DOTALL)
    if not match:
        print(f"WARN: Could not find atom id={atom_id}")
        continue
    
    atom_obj = match.group(1)
    
    if 'animationHtml' in atom_obj:
        print(f"Atom {atom_id} already has animationHtml, skipping")
        continue
    
    # Escape for TypeScript template string
    escaped = anim_json.replace('\\', '\\\\').replace('`', '\\`').replace('$', '\\$')
    ts_string = f"`{escaped}`"
    
    # Insert animationHtml before the last }
    new_atom = atom_obj.rstrip()[:-1] + f", animationHtml: {ts_string}" + atom_obj[-1:]
    content = content.replace(atom_obj, new_atom, 1)
    print(f"Inserted animation into atom id={atom_id} ({anim_key})")

with open(seed_path, "w", encoding="utf-8") as f:
    f.write(content)

print(f"Done. Updated {len(mapping)} atoms.")
