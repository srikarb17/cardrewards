# Roadmap

## Card request processing (2026-09-19)
- [ ] Review 3 pending requests: YES Bank PaisaSave, "SBI Flipkart", SBI BPCL
- [ ] Add genuinely missing cards with sourced data; unsupported fields stay needs_verification
- [ ] Add/update Redeem mappings where supported
- [ ] Mark requests processed (actioned / duplicate) with reviewer note; keep history
- [ ] Improve request form: variant/network, source link; confirm submission confirmation exists
- [ ] Run data audit, typecheck, tests, build

## Production fixes brief (2026-10-10)
- [x] T1 SBI Cashback copy + statement-cycle caps
- [x] T2 Remove false cap-tracking claims; blank optional input = unknown
- [x] T3 Axis Cashback progressive slabs
- [x] T4 Airtel Axis dynamic caps (Airtel Thanks channel check not modelled: no channel input)
- [~] T5 Cap period types (added; only SBI set, others say "requires verification")
- [ ] T6 CardDataVerification component + freshness tiers
- [x] T7 Methodology copy
- [ ] T8 Real HTTP 404 (hosting-level, needs platform check)
- [ ] T9/T10 SEO prerender + per-URL lastmod review
- [ ] T11 Bundle split (main 960.8 kB / 271.3 kB gzip)
- [ ] T12 Analytics event audit
