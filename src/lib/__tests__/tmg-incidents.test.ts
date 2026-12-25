import { freshIncidents, parseIncidents, versionOf } from '../tmg-incidents';

// Same markup as the TMG page, with made-up incidents.
const PAGE = `<html><p class="incTitol">Not this one</p>
<h1 class="h1-incidencies">Incidències</h1>
<div class="incid"><p class="incTitol">Desviament <span class="boxlinia L1">L1</span><span class="boxlinia L7">L7</span> per obres</p>
<p id="idTxt101" class="incIntro">Parada anul&middot;lada a l&#8217;inici.<br/>
<br/>
- Fins divendres.</p>
</div><div class="incid"><p class="incTitol">Altres</p>
<p id="idTxt102" class="incIntro">Text.</p></div></div>`;

describe('parseIncidents', () => {
  it('reads title, text, lines and id', () => {
    expect(parseIncidents(PAGE)).toEqual([
      { id: '101', title: 'Desviament L1 L7 per obres', body: 'Parada anul·lada a l’inici.\n\n- Fins divendres.', lines: ['L1', 'L7'] },
      { id: '102', title: 'Altres', body: 'Text.', lines: [] },
    ]);
  });

  it('tells no incidents from a page it does not know', () => {
    expect(parseIncidents('<h1 class="h1-incidencies">Incidències</h1><p>Cap</p>')).toEqual([]);
    expect(parseIncidents('<h1>503</h1>')).toBeNull();
    expect(parseIncidents('<h1 class="h1-incidencies">x</h1><div class="incid"><b>new markup</b></div>')).toBeNull();
  });
});

describe('freshIncidents', () => {
  it('leaves out the reviewed ones until TMG rewrites them', () => {
    const [first, second] = parseIncidents(PAGE)!;
    const reviewed = [versionOf(first)];
    expect(freshIncidents([first, second], reviewed)).toEqual([second]);
    expect(freshIncidents([{ ...first, body: 'Fins dilluns.' }], reviewed)).toHaveLength(1);
  });
});
