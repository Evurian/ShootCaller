import { describe, expect, it } from 'vitest';
import { aliveTowers, destroyedTowers, effectMarkup, mapEffectFor, pitObjective, renderMap } from '../src/ui/mapFx';
import { towerSlots } from '../src/ui/riftMap';
import { baronIcon, dragonIcon, heraldIcon } from '../src/ui/icons';
import type { Skill } from '../src/engine/types';

const rec = (skill: Skill, success = true, timedOut = false, templateId = 't1') => ({
  skill,
  templateId,
  success,
  timedOut,
});

describe('mapEffectFor', () => {
  it('maps skills to effect kinds', () => {
    expect(mapEffectFor(rec('waves')).kind).toBe('push');
    expect(mapEffectFor(rec('fights')).kind).toBe('fight');
    expect(mapEffectFor(rec('objectives')).kind).toBe('objective');
    expect(mapEffectFor(rec('vision')).kind).toBe('ward');
    expect(mapEffectFor(rec('tempo')).kind).toBe('rotate');
  });

  it('distinguishes success, failure and timeout', () => {
    expect(mapEffectFor(rec('fights', true)).success).toBe(true);
    expect(mapEffectFor(rec('fights', false)).success).toBe(false);
    expect(mapEffectFor(rec('fights', true, true)).success).toBe(false);
  });

  it('is deterministic and picks a valid zone', () => {
    expect(mapEffectFor(rec('waves', true, false, 'abc'))).toEqual(mapEffectFor(rec('waves', true, false, 'abc')));
    expect(['dragon', 'baron']).toContain(mapEffectFor(rec('objectives')).zone);
  });
});

describe('renderMap', () => {
  const count = (html: string, re: RegExp) => (html.match(re) ?? []).length;

  it('renders towers according to state', () => {
    const even = renderMap({ towers: 0, objectives: 0 });
    expect(count(even, /map-tower ally alive/g)).toBe(9);
    expect(count(even, /map-tower enemy alive/g)).toBe(9);
    const ahead = renderMap({ towers: 2, objectives: 1 });
    expect(count(ahead, /map-tower enemy alive/g)).toBe(7);
    expect(count(ahead, /map-tower enemy ruin/g)).toBe(2);
    expect(ahead).toContain('owned');
  });

  it('has exactly 9 towers per team, 3 per lane, one of each tier', () => {
    for (const team of ['ally', 'enemy'] as const) {
      const slots = towerSlots(team);
      expect(slots).toHaveLength(9);
      for (const lane of ['top', 'mid', 'bot'] as const) {
        const tiers = slots.filter((s) => s.lane === lane).map((s) => s.tier).sort();
        expect(tiers).toEqual(['inhibitor', 'inner', 'outer']);
      }
      expect(new Set(slots.map((s) => `${s.x},${s.y}`)).size).toBe(9);
    }
    const html = renderMap({ towers: 0, objectives: 0 });
    expect(count(html, /map-tower /g)).toBe(18);
    expect(count(html, /map-tower ally /g)).toBe(9);
    expect(count(html, /map-tower enemy /g)).toBe(9);
  });

  it('shows the Herald before Baron spawns and distinct objective icons', () => {
    expect(pitObjective(8)).toBe('herald');
    expect(pitObjective(25)).toBe('baron');
    expect(renderMap({ towers: 0, objectives: 0, minute: 8 })).toContain('map-objective herald');
    expect(renderMap({ towers: 0, objectives: 0, minute: 25 })).toContain('map-objective baron');
    expect(new Set([baronIcon(), heraldIcon(), dragonIcon()]).size).toBe(3);
  });

  it('maps tower lead to destroyed towers', () => {
    expect(destroyedTowers(-99)).toEqual({ ally: 9, enemy: 0 });
    expect(destroyedTowers(NaN)).toEqual({ ally: 0, enemy: 0 });
  });

  it('marks objectives that change owner so they can animate', () => {
    const claimed = renderMap({ towers: 0, objectives: 1 }, 0, 0);
    expect(count(claimed, /map-objective \w+ owned claim/g)).toBe(2);
    const unchanged = renderMap({ towers: 0, objectives: 1 }, 0, 2);
    expect(count(unchanged, /claim/g)).toBe(0);
    expect(count(renderMap({ towers: 0, objectives: 0 }), /claim/g)).toBe(0);
  });

  it('never removes towers and animates the ones that fall', () => {
    const html = renderMap({ towers: 1, objectives: 0 }, 0);
    expect(count(html, /map-tower /g)).toBe(18);
    expect(count(html, /map-tower enemy dying/g)).toBe(1);
  });

  it('handles extreme values', () => {
    expect(aliveTowers(-99)).toEqual({ ally: 0, enemy: 3 });
    expect(aliveTowers(99)).toEqual({ ally: 3, enemy: 0 });
    expect(aliveTowers(NaN)).toEqual({ ally: 3, enemy: 3 });
    expect(renderMap({ towers: -5, objectives: -9 })).toContain('lost');
  });
});

describe('option label', () => {
  it('makes different calls in the same skill look different', () => {
    const fight = mapEffectFor({ ...rec('fights'), optionLabel: 'Collapse on the mid laner' });
    const stay = mapEffectFor({ ...rec('fights'), optionLabel: 'Stay on your side and farm' });
    expect(fight.kind).toBe('fight');
    expect(stay.kind).toBe('hold');
    expect(effectMarkup(fight)).not.toEqual(effectMarkup(stay));
    expect(mapEffectFor({ ...rec('tempo'), optionLabel: 'Siege the tower as a team' }).kind).toBe('push');
  });

  it('understands the Spanish option labels', () => {
    const kind = (optionLabel: string) => mapEffectFor({ ...rec('tempo'), optionLabel }).kind;
    expect(kind('Rotar al objetivo menor')).toBe('rotate');
    expect(kind('Seguir cobrando oro y poner centinelas (wards)')).toBe('ward');
    expect(kind('Colapsar sobre el mid rival')).toBe('fight');
    expect(kind('Quedarte en tu lado cobrando oro')).toBe('hold');
    expect(kind('Volver a base y comprar')).toBe('hold');
    expect(kind('Ir por el objetivo ya')).toBe('objective');
    expect(kind('Asediar la torre en equipo')).toBe('push');
    expect(kind('Empujar la oleada y mantener tu l\u00ednea')).toBe('push');
    expect(kind('Disputar el objetivo')).toBe('fight');
  });
});

describe('effectMarkup', () => {
  it('produces variant classes for every kind', () => {
    for (const skill of ['waves', 'fights', 'objectives', 'vision', 'tempo'] as Skill[]) {
      expect(effectMarkup(mapEffectFor(rec(skill, true)))).toContain('fx-ok');
      expect(effectMarkup(mapEffectFor(rec(skill, false)))).toContain('fx-fail');
    }
  });
});
