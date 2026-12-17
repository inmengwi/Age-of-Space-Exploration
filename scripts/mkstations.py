# Builds art/prompts/stations.json: one exterior per station (from the game data,
# dumped to /tmp/stations.json) and the eight shared facility interiors.
import json
style = json.load(open('art/prompts/crew-01.json'))['style']
style['scene'] += ' Full-bleed image to every edge: no black letterbox bars, no frame, no panel borders.'
style['exterior'] = ('Very wide establishing shot of a space station or settlement seen from outside, composed as a long horizontal band: '
    'the station stretched across the middle third of the frame so a thin horizontal crop through the centre still shows it, '
    'the world or sky around it in the upper and lower thirds. ' + style['scene'])
FACTION = {
 'earth': 'Earth Union: clean white and navy modules, orderly docks, blue navigation lights',
 'mars': 'Mars Commerce League: rust-red sandstone and copper plating, merchant banners as light patterns',
 'jupiter': 'Jovian free port: patched, improvised, ice-carved, crowded with small ships',
 'pirate': 'pirate den: hidden in rocks, salvaged hull plates, red warning lamps',
 'numa': 'built by the Numa, a heavy-world people: massive squat stone-and-bronze architecture, deep shafts',
 'arsel': 'built by the Arsel, a sea people under three suns: flowing shell-like towers, teal and violet glow',
 'silen': 'built by the Silen: slender cylinders hidden in the shadow of an icy ring, pale lilac light',
 'nomad': 'wandering fleet: old slow ships lashed together with cables and ropes, lanterns',
 'deep': 'remote deep-space outpost: small, rugged, far from everything',
}
ECON = {'core': 'a large busy hub', 'mining': 'a mining station with ore haulers', 'agri': 'a farming colony with greenhouses and fields',
        'frontier': 'a small frontier outpost', 'research': 'a research observatory with antennas and telescopes'}
KIND = {'moon': 'a moon', 'rocky': 'a rocky planet', 'belt': 'an asteroid or debris belt', 'superearth': 'a large super-Earth', 'gas': 'a gas giant',
        'nebula': 'inside a glowing nebula', 'giant': 'near a huge red supergiant star', 'cluster': 'inside a dense star cluster', 'neutron': 'near a spinning pulsar'}
items = []
for s in json.load(open('/tmp/stations.json')):
    st = s['st']
    prompt = (f"Station: {st['name']} (game id {s['id']}), located at {KIND.get(s['kind'], s['kind'])}. "
              f"Style of the builders: {FACTION.get(st['faction'], '')}. It is {ECON.get(st['economy'], '')}.\n"
              f"Description in Korean (understand it, do not draw any words): {st.get('desc', '')} {s.get('note', '')}\n"
              "Show the station from outside with a few ships arriving or docked, small enough to give scale.")
    items.append({'id': 'station_' + s['id'], 'kind': 'exterior', 'aspect': '21:9', 'prompt': prompt})
ROOMS = {
 'supply': 'The supply depot of a station: racks of fuel cells, food crates and spare parts, a long counter with a quartermaster, a cargo loader, a window onto the docks.',
 'dock': 'The cargo dock of a station: an open bay with a freighter alongside, dockworkers and loaders moving containers, cranes, a job list glowing on a wall screen.',
 'contracts': 'The contracts hall of a station: a wall-sized board of glowing job notices without readable text, captains and brokers studying it, benches, a window to space.',
 'market': 'The trading floor of a station: stalls and cargo crates, holographic price columns without readable text, merchants bargaining, hanging lights.',
 'shipyard': 'A station shipyard: a ship in a huge construction cradle under repair, welding sparks, gantries, engineers in harnesses, a big window to space.',
 'academy': 'The front desk of a scientific academy on a station: a quiet hall with star charts and planet globes, an archivist at a reception desk, display cases of probe samples.',
 'broker': 'A data broker\'s den on a station: a cramped back room with stacked data drives, glowing monitors, a shady broker in the shadows behind a desk.',
 'tavern': 'A station tavern: a warm crowded bar where spacers drink and talk, a bartender, booths, a window onto a planet, amber lamps and cyan screens.',
}
for k, v in ROOMS.items():
    items.append({'id': 'room_' + k, 'kind': 'scene', 'aspect': '21:9', 'prompt': v + ' Wide interior shot with people as small figures; lived-in and practical.'})
out = {'batch': 'stations', 'mode': 'batch', 'models': ['gemini-3.1-flash-image'], 'fallback': False,
       'sizes': {'portrait': '512', 'scene': '1K', 'exterior': '1K'}, 'style': style, 'items': items}
json.dump(out, open('art/prompts/stations.json', 'w'), ensure_ascii=False, indent=2); open('art/prompts/stations.json', 'a').write('\n')
print(len(items), 'items')
