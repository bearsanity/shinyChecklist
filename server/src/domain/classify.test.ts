import { describe, expect, it } from 'vitest';
import { classify, parseTags } from './classify';

type Expect = {
  costume?: boolean;
  mega?: boolean;
  primal?: boolean;
  shadow?: boolean;
  dynamax?: boolean;
  gigantamax?: boolean;
  region?: 'alola' | 'galarian' | 'hisuian' | 'paldean' | null;
  alternate?: boolean;
  gender?: boolean;
  baby?: boolean;
  gen: number;
};

// Every pid below is a real row from data/pm.csv (tag column copied as-is), except the synthetic
// shadow/dynamax rows at the end (pm150.fSHADOW, pm150 tagged shadow, pm94.fDYNAMAX): the CSV has none
// yet, but the original app's tag code already knows DYNAMAX and the schema must handle them.
const cases: Array<[pid: string, tag: string, expected: Expect]> = [
  ['pm1', '', { gen: 1 }],
  ['pm25', '', { gen: 1 }],
  ['pm172', 'baby', { baby: true, gen: 2 }],
  ['pm3.fMEGA', '', { mega: true, gen: 1 }],
  ['pm6.fMEGA_X', '', { mega: true, gen: 1 }],
  ['pm150.fMEGA_Y', '', { mega: true, gen: 1 }],
  ['pm382.fPRIMAL', '', { primal: true, gen: 3 }],
  ['pm383.fPRIMAL', '', { primal: true, gen: 3 }],
  ['pm6.fGIGANTAMAX', '', { gigantamax: true, gen: 1 }],
  ['pm849.fGIGANTAMAX', '', { gigantamax: true, gen: 8 }],
  ['pm19.fALOLA', '', { region: 'alola', gen: 1 }],
  ['pm26.fALOLA', '', { region: 'alola', gen: 1 }],
  ['pm52.fGALARIAN', '', { region: 'galarian', gen: 1 }],
  ['pm555.fGALARIAN_STANDARD', '', { region: 'galarian', gen: 5 }],
  ['pm58.fHISUIAN', '', { region: 'hisuian', gen: 1 }],
  ['pm503.fHISUIAN', '', { region: 'hisuian', gen: 5 }],
  ['pm194.fPALDEA', '', { region: 'paldean', gen: 2 }],
  ['pm77.fGALARIAN.cGOFEST_2021_NOEVOLVE', 'costume', { region: 'galarian', costume: true, gen: 1 }],
  ['pm25.cHOLIDAY_2016', 'costume', { costume: true, gen: 1 }],
  ['pm104.cFALL_2023', 'costume', { costume: true, gen: 1 }],
  ['pm143.cNIGHTCAP', 'costume', { costume: true, gen: 1 }],
  ['pm172.cHOLIDAY_2016', 'baby=costume', { costume: true, baby: true, gen: 2 }],
  ['pm25.fFALL_2019', 'costume', { costume: true, gen: 1 }],
  ['pm25.fWCS_2022', 'costume', { costume: true, gen: 1 }],
  ['pm25.fDIWALI_2024', 'costume', { costume: true, gen: 1 }],
  ['pm25.fKARIYUSHI', 'costume', { costume: true, gen: 1 }],
  ['pm79.f2020', 'costume', { costume: true, gen: 1 }],
  ['pm999.fCOIN_A1', 'costume', { costume: true, gen: 9 }],
  ['pm132.fSPRING_2026_A', 'costume', { costume: true, gen: 1 }],
  ['pm710.fSMALL.cFALL_2022', 'costume', { costume: true, alternate: true, gen: 6 }],
  ['pm710.fAVERAGE.cFALL_2022', 'costume', { costume: true, gen: 6 }],
  ['pm710.fSUPER', '', { alternate: true, gen: 6 }],
  ['pm710.fAVERAGE', '', { gen: 6 }],
  ['pm201.fUNOWN_A', '', { alternate: true, gen: 2 }],
  ['pm201.fUNOWN_QUESTION_MARK', '', { alternate: true, gen: 2 }],
  ['pm327.f00', '', { alternate: true, gen: 3 }],
  ['pm327.f08', '', { alternate: true, gen: 3 }],
  ['pm412.fBURMY_PLANT', '', { gen: 4 }],
  ['pm412.fBURMY_SANDY', '', { alternate: true, gen: 4 }],
  ['pm413.fWORMADAM_TRASH', '', { alternate: true, gen: 4 }],
  ['pm487.fALTERED', '', { gen: 4 }],
  ['pm487.fORIGIN', '', { alternate: true, gen: 4 }],
  ['pm483.fORIGIN', '', { alternate: true, gen: 4 }],
  ['pm351.fRAINY', '', { alternate: true, gen: 3 }],
  ['pm421.fSUNNY', '', { alternate: true, gen: 4 }],
  ['pm421.fOVERCAST', '', { gen: 4 }],
  ['pm585.fSUMMER', '', { alternate: true, gen: 5 }],
  ['pm585.fSPRING', '', { gen: 5 }],
  ['pm646.fNORMAL', '', { gen: 5 }],
  ['pm646.fBLACK', '', { alternate: true, gen: 5 }],
  ['pm666.fMEADOW', '', { gen: 6 }],
  ['pm666.fICY_SNOW', '', { alternate: true, gen: 6 }],
  ['pm676.fPHARAOH', '', { alternate: true, gen: 6 }],
  ['pm745.fMIDNIGHT', '', { alternate: true, gen: 7 }],
  ['pm800.fDUSK_MANE', '', { alternate: true, gen: 7 }],
  ['pm888.fCROWNED_SWORD', '', { alternate: true, gen: 8 }],
  ['pm925.fFAMILY_OF_FOUR', '', { alternate: true, gen: 9 }],
  ['pm982.fTHREE', '', { alternate: true, gen: 9 }],
  ['pm202.g2', '', { gender: true, gen: 2 }],
  ['pm202.cJAN_2020_NOEVOLVE.g2', 'costume', { costume: true, gender: true, gen: 2 }],
  ['pm521.g2', '', { gender: true, gen: 5 }],
  ['pm592.fFEMALE', '', { gender: true, gen: 5 }],
  ['pm876.fMALE', '', { gen: 8 }],
  ['pm876.fFEMALE', '', { gender: true, gen: 8 }],
  ['pm1000', '', { gen: 9 }],
  ['pm809', '', { gen: 7 }],
  ['pm810', '', { gen: 8 }],
  ['pm150.fSHADOW', '', { shadow: true, gen: 1 }],
  ['pm150', 'shadow', { shadow: true, gen: 1 }],
  ['pm94.fDYNAMAX', '', { dynamax: true, gen: 1 }],
];

describe('classify()', () => {
  it('has at least 40 cases', () => expect(cases.length).toBeGreaterThanOrEqual(40));

  it.each(cases)('%s [tag=%s]', (pid, tag, e) => {
    const c = classify(pid, tag);
    expect({
      costume: c.isCostume,
      mega: c.isMega,
      primal: c.isPrimal,
      shadow: c.isShadow,
      dynamax: c.isDynamax,
      gigantamax: c.isGigantamax,
      region: c.region,
      alternate: c.isAlternateForm,
      gender: c.isGenderVariant,
      baby: c.isBaby,
      gen: c.gen,
    }).toEqual({
      costume: e.costume ?? false,
      mega: e.mega ?? false,
      primal: e.primal ?? false,
      shadow: e.shadow ?? false,
      dynamax: e.dynamax ?? false,
      gigantamax: e.gigantamax ?? false,
      region: e.region ?? null,
      alternate: e.alternate ?? false,
      gender: e.gender ?? false,
      baby: e.baby ?? false,
      gen: e.gen,
    });
    expect(c.unplaced).toEqual([]);
  });

  it('parses dex, form and costume tokens', () => {
    const c = classify('pm710.fSMALL.cFALL_2022', 'costume');
    expect(c.dex).toBe(710);
    expect(c.form).toBe('SMALL');
    expect(c.costume).toBe('FALL_2022');
  });

  it('flags unknown form tokens for review and defaults them to alternate', () => {
    const c = classify('pm999.fSOMETHING_NEW', '');
    expect(c.isAlternateForm).toBe(true);
    expect(c.unplaced).toHaveLength(1);
  });

  it('flags unparseable pids, unknown tags, odd gender segments and out-of-range dex', () => {
    expect(classify('pikachu', '').unplaced[0]).toMatch(/unparseable/);
    expect(classify('pm25', 'legendary').unplaced[0]).toMatch(/unknown tag/);
    expect(classify('pm25.g3', '').unplaced[0]).toMatch(/gender/);
    expect(classify('pm2000', '').unplaced[0]).toMatch(/outside/);
  });

  it('splits tags on "=" like the original app', () => {
    expect(parseTags('costume=baby')).toEqual(['costume', 'baby']);
    expect(parseTags(' ')).toEqual([]);
  });
});
