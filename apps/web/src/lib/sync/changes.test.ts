import { describe, expect, it } from 'vitest';
import { saveGoalOperation, saveTaskOperation, toFormData } from '../operations';
import { bodyToFields, changedFields, describeChanges } from './changes';
import { pageAssets } from './offline-pages';

describe('changedFields', () => {
  it('ne garde que les champs modifiés', () => {
    expect(
      changedFields(
        { title: 'A', tags: ['x'], projectId: null, budget: 3 },
        { title: 'B', tags: ['x'], projectId: null, budget: undefined, status: undefined },
      ),
    ).toEqual({ title: 'B' });
  });

  it('voit une valeur effacée ou remise à sa valeur d’origine', () => {
    expect(changedFields({ projectId: 'p1' }, { projectId: null })).toEqual({ projectId: null });
    expect(changedFields({ title: 'B' }, { title: 'A' })).toEqual({ title: 'A' });
  });
});

describe('bodyToFields', () => {
  it.each([
    [
      saveTaskOperation,
      {
        id: 't1',
        title: 'Tâche',
        description: '',
        projectId: '',
        dueDate: '2026-12-27T10:30',
        estimatedMinutes: '15',
        tags: 'a, b',
      },
    ],
    [
      saveGoalOperation,
      { id: 'g1', title: 'But', targetDate: '2026-12-31', projectIds: ['p1', 'p2'] },
    ],
  ])('redonne au formulaire les valeurs mises en attente', (operation, fields) => {
    const body = operation(toFormData(fields)).body!;
    const restored = operation(toFormData({ ...bodyToFields(body), id: fields.id })).body;
    expect(restored).toEqual(body);
  });
});

describe('describeChanges', () => {
  it('compare lisiblement les deux versions', () => {
    const changes = describeChanges(
      { status: 'DONE', dueDate: '2026-12-27T10:30:00.000Z', tags: [], projectId: 'p1' },
      { status: 'TODO', dueDate: null, tags: [{ name: 'maison' }], project: { name: 'Jardin' } },
    );
    expect(changes.map(({ label, mine, theirs }) => [label, mine, theirs])).toEqual([
      ['Statut', 'Terminé', 'À faire'],
      ['Échéance', '2026-12-27 10:30', 'vide'],
      ['Tags', 'vide', 'maison'],
      ['Projet', 'modifié', 'Jardin'],
    ]);
  });
});

describe('pageAssets', () => {
  it('relève une seule fois les scripts et les styles', () => {
    const html =
      '<link href="/_next/static/a.css"><script src="/_next/static/b.js"></script>["/_next/static/b.js"]';
    expect(pageAssets(html)).toEqual(['/_next/static/a.css', '/_next/static/b.js']);
  });
});
