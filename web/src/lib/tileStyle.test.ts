import { describe, expect, it } from 'vitest';
import { parseTileStyle } from './tileStyle';

describe('parseTileStyle', () => {
  it('parses the CSV style column', () => {
    expect(parseTileStyle('--w: 115%; --l: 0%; --t: -15%')).toEqual({ '--w': '115%', '--l': '0%', '--t': '-15%' });
    expect(parseTileStyle('--t: -15%;--l: -10%')).toEqual({ '--t': '-15%', '--l': '-10%' });
  });
  it('drops anything that is not a whitelisted offset', () => {
    expect(parseTileStyle('background: url(x); --t: calc(1px); --w: 10vw; --l: 5px')).toEqual({ '--l': '5px' });
    expect(parseTileStyle(null)).toEqual({});
  });
});
