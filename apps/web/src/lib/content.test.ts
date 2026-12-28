import { describe, expect, it } from 'vitest';
import { withLinkedProjects } from './content';

const active = { id: 'a', name: 'Actif' };
const archived = { id: 'b', name: 'Archivé' };

describe('withLinkedProjects', () => {
  it('garde un projet lié absent de la liste, pour ne pas effacer le lien', () => {
    expect(withLinkedProjects([active], archived)).toEqual([active, archived]);
    expect(withLinkedProjects([active], [active, archived])).toEqual([active, archived]);
  });

  it('ne change rien sans projet lié', () => {
    expect(withLinkedProjects([active], null)).toEqual([active]);
    expect(withLinkedProjects([active], undefined)).toEqual([active]);
  });
});
