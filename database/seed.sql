INSERT INTO karigar.regions VALUES ('jaipur','Jaipur'), ('prayagraj','Prayagraj') ON CONFLICT DO NOTHING;
INSERT INTO karigar.crafts VALUES
  ('ceramics','Ceramics','Clay forms and surface studies.'),
  ('textiles','Textiles','Studies in thread, cloth and pattern.')
ON CONFLICT DO NOTHING;
INSERT INTO karigar.makers(slug,account_id,region_slug,name,biography,featured)
VALUES
  ('courtyard-clay',(SELECT id FROM karigar.accounts WHERE email='artisan@karigar.test'),'jaipur','Courtyard Clay','Fictional workshop for the Jaipur ceramics scenario.',true),
  ('river-loom',NULL,'prayagraj','River Loom','Fictional workshop for the Prayagraj textile scenario.',true),
  ('paper-window',NULL,'prayagraj','Paper Window','Fictional story-only participant in the Prayagraj scenario.',true)
ON CONFLICT DO NOTHING;
INSERT INTO karigar.maker_private VALUES
  ('courtyard-clay','DEMO-PRIVATE-PHONE','DEMO-PRIVATE-ADDRESS','DEMO-PRIVATE-PAYOUT','hi','studio'),
  ('river-loom',NULL,NULL,NULL,'hi','phone') ON CONFLICT DO NOTHING;
INSERT INTO karigar.maker_crafts VALUES
  ('courtyard-clay','ceramics'),('river-loom','textiles'),('paper-window','textiles') ON CONFLICT DO NOTHING;
INSERT INTO karigar.assignments
SELECT id,'courtyard-clay' FROM karigar.accounts WHERE email='coordinator@karigar.test' ON CONFLICT DO NOTHING;
INSERT INTO karigar.partnerships VALUES
  ('courtyard-clay','2026-12-01T00:00:00Z'),('river-loom','2026-12-01T00:00:00Z') ON CONFLICT DO NOTHING;
INSERT INTO karigar.stories(slug,maker_slug,craft_slug,title,body,attribution,origin,published) VALUES
  ('clay-and-light','courtyard-clay','ceramics','Clay and light','An illustrative account of testing the profile of a clay vessel.','Karigar demo editorial','karigar',true),
  ('two-lines-of-thread','river-loom','textiles','Two lines of thread','A fictional workshop note on trying two orders of coloured thread.','River Loom demo workshop','maker',true),
  ('a-window-of-cloth','paper-window','textiles','A window of cloth','An illustrative community account of a tabletop textile study.','Fictional demo contributor','community',true)
ON CONFLICT DO NOTHING;
INSERT INTO karigar.story_confirmations VALUES
  ('clay-and-light','2026-12-02T00:00:00Z'),('a-window-of-cloth','2026-12-02T00:00:00Z') ON CONFLICT DO NOTHING;
INSERT INTO karigar.contributions(story_slug,contributor_id,private_contact_lead,provenance)
SELECT 'a-window-of-cloth', id, 'DEMO-PRIVATE-LEAD', 'Original fictional example'
FROM karigar.accounts WHERE email='buyer@karigar.test' ON CONFLICT DO NOTHING;
INSERT INTO karigar.pieces(slug,maker_slug,craft_slug,title,material,dimensions,summary) VALUES
  ('low-clay-bowl','courtyard-clay','ceramics','Low clay bowl','Clay','18 × 5 cm','Illustrative finished piece in demo custody.'),
  ('border-cloth','river-loom','textiles','Border cloth','Cotton','60 × 40 cm','Illustrative finished piece held by the maker.'),
  ('fluted-planter','courtyard-clay','ceramics','Fluted planter','Clay','Example: 14 × 16 cm','Illustrative repeatable planter design.'),
  ('woven-wall-study','river-loom','textiles','Woven wall study','Cotton',NULL,'Illustrative example for discussing a new work.')
ON CONFLICT DO NOTHING;
INSERT INTO karigar.listings VALUES
  ('low-clay-bowl','low-clay-bowl','courtyard-clay','store',true),
  ('border-cloth','border-cloth','river-loom','artisan',true),
  ('fluted-planter','fluted-planter','courtyard-clay','made_for_you',true),
  ('woven-wall-study','woven-wall-study','river-loom','commission',true)
ON CONFLICT DO NOTHING;
INSERT INTO karigar.listing_versions VALUES
  ('low-clay-bowl',1,180000,'DEMO. Exact piece with simulated store custody.','2026-12-02T00:00:00Z'),
  ('border-cloth',1,240000,'DEMO. Confirm availability with the maker before payment.','2026-12-02T00:00:00Z'),
  ('fluted-planter',1,260000,'DEMO. Offer uses maker-approved choices and requires confirmation.','2026-12-02T00:00:00Z'),
  ('woven-wall-study',1,NULL,'DEMO. Enquiry begins a discussion. Price follows a maker proposal.','2026-12-02T00:00:00Z')
ON CONFLICT DO NOTHING;
INSERT INTO karigar.demo_stock VALUES ('low-clay-bowl','store','2026-12-02T00:00:00Z',true) ON CONFLICT DO NOTHING;
SELECT karigar.seed_discovery_links();

UPDATE karigar.makers SET account_id = (SELECT id FROM karigar.accounts WHERE email='river-artisan@karigar.test')
WHERE slug='river-loom' AND illustrative AND account_id IS NULL;
INSERT INTO karigar.assignments
SELECT id,'river-loom' FROM karigar.accounts WHERE email='river-coordinator@karigar.test' ON CONFLICT DO NOTHING;
INSERT INTO karigar.custody_receipts(listing_slug,condition_note,reference)
SELECT listing_slug,'DEMO receipt. One Low clay bowl inspected in good condition.','DEMO-RCPT-BOWL-01'
FROM karigar.demo_stock WHERE listing_slug='low-clay-bowl'
ON CONFLICT DO NOTHING;
INSERT INTO karigar.option_sets
SELECT 'fluted-planter',m.account_id,'2026-12-02T00:00:00Z',
  '{
    "baseDays": 12,
    "groups": [
      {"id":"size","label":"Size","hi":"आकार","options":[
        {"id":"compact","label":"Compact · 14 × 16 cm","hi":"छोटा · 14 × 16 सेमी","minor":0,"days":0},
        {"id":"large","label":"Large · 19 × 22 cm","hi":"बड़ा · 19 × 22 सेमी","minor":80000,"days":4}]},
      {"id":"finish","label":"Finish","hi":"सतह","options":[
        {"id":"natural","label":"Natural terracotta","hi":"प्राकृतिक टेराकोटा","minor":0,"days":0},
        {"id":"burnished","label":"Hand burnished","hi":"हाथ से चमकाई सतह","minor":25000,"days":3}]}
    ],
    "excluded": [{"size":"large","finish":"burnished"}]
  }'::jsonb
FROM karigar.makers m WHERE m.slug='courtyard-clay' AND m.illustrative AND m.account_id IS NOT NULL
ON CONFLICT DO NOTHING;
INSERT INTO karigar.commission_capacity
SELECT slug,account_id,'2026-12-02T00:00:00Z',8 FROM karigar.makers
WHERE slug='river-loom' AND illustrative AND account_id IS NOT NULL
ON CONFLICT DO NOTHING;
