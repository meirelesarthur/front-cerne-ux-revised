// Parceiro pelo endereço (protótipo): primeiro pedaço do endereço, depois `?parceiro=`, depois a aba.
import { describe, expect, it } from 'vitest';

import { PARTNER_BRANDS, partnerBrandOf, resolvePartnerSlug } from './brandPartners';

describe('parceiro pelo endereço', () => {
  it('lê o parceiro do primeiro pedaço do endereço', () => {
    expect(resolvePartnerSlug('parceiro1.localhost', '')).toBe('parceiro1');
    expect(resolvePartnerSlug('parceiro2.cerne.test', '')).toBe('parceiro2');
    expect(resolvePartnerSlug('PARCEIRO3.cerne.test', '')).toBe('parceiro3');
  });

  it('endereço desconhecido usa a marca padrão', () => {
    expect(resolvePartnerSlug('localhost', '')).toBeNull();
    expect(resolvePartnerSlug('outro.cerne.test', '')).toBeNull();
    expect(partnerBrandOf(null)).toBeNull();
  });

  it('aceita ?parceiro= quando o endereço é um só e lembra a escolha na aba', () => {
    expect(resolvePartnerSlug('revisao.example.test', '?parceiro=parceiro2')).toBe('parceiro2');
    expect(resolvePartnerSlug('revisao.example.test', '', 'parceiro2')).toBe('parceiro2');
    // `?parceiro=` com valor desconhecido volta para a Cerne, mesmo com escolha guardada.
    expect(resolvePartnerSlug('revisao.example.test', '?parceiro=cerne', 'parceiro2')).toBeNull();
  });

  it('o endereço vence o que estiver no ?parceiro=', () => {
    expect(resolvePartnerSlug('parceiro1.localhost', '?parceiro=parceiro3')).toBe('parceiro1');
  });

  it('cada parceiro tem nome, cor e os três logos', () => {
    const brands = Object.values(PARTNER_BRANDS);
    expect(brands).toHaveLength(3);
    expect(new Set(brands.map((b) => b.colorKey)).size).toBe(3);
    for (const brand of brands) {
      expect(brand.displayName).not.toBe('');
      expect(brand.logos.full).toMatch(/^data:image\/svg\+xml/);
      expect(brand.logos.fullDark).toMatch(/^data:image\/svg\+xml/);
      expect(brand.logos.symbol).toMatch(/^data:image\/svg\+xml/);
    }
  });
});
