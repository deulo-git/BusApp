import { type Notice, noticeKeys } from '../notices';

const notice: Notice = { id: 'works', from: '20261220', to: '20261230', updated: '2026-12-20T10:00', lines: [], title: { ca: 'a', es: 'a', en: 'a' }, effects: [] };
const incident = { id: '7', title: 'Tall', body: 'Pl. Catalunya', lines: ['L1'] };

describe('noticeKeys', () => {
  it('stays the same while nothing changes', () => {
    expect(noticeKeys([notice], [incident])).toEqual(noticeKeys([{ ...notice }], [{ ...incident }]));
  });

  it('changes when a notice is updated or TMG rewrites an incident', () => {
    const [a, b] = noticeKeys([notice], [incident]);
    const [c, d] = noticeKeys([{ ...notice, updated: '2026-12-21T10:00' }], [{ ...incident, body: 'Pl. Marquès de Camps' }]);
    expect(c).not.toBe(a);
    expect(d).not.toBe(b);
  });
});
