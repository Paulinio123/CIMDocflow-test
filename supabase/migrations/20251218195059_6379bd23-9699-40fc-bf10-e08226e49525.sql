-- Insert user-department mappings for Kombi Bouwmaterialen
-- Company ID: 6c5e78fc-9027-4b34-aa2f-e470409fc26a

INSERT INTO user_departments (user_id, department_id, company_id, role) VALUES
-- Inkoop4: Jan van Herpen
('3d4a824b-dc90-42f6-8be7-9561703799ac', 'a536093b-264d-4ab8-8d7d-0d090556370d', '6c5e78fc-9027-4b34-aa2f-e470409fc26a', 'member'),

-- Inkoop5: Joost Houbraken
('8692f126-c675-4fe2-aa45-8e7ab998c62f', '78cdf081-380d-4773-ae45-d7070f27a08e', '6c5e78fc-9027-4b34-aa2f-e470409fc26a', 'member'),

-- Inkoop6: Rene Ceelen
('0a81dd10-2a12-44ef-a175-5ce02fe52bd4', 'dcd5a45c-6479-4e04-8395-77c0c3ec1adc', '6c5e78fc-9027-4b34-aa2f-e470409fc26a', 'member'),

-- Inkoop7: Rick van de Laar, Olaf Prinssen
('87403c45-9e7f-4716-8f12-2f554de08ed6', 'e9acb7fa-3e15-4c20-8d56-911ff69aaf7d', '6c5e78fc-9027-4b34-aa2f-e470409fc26a', 'member'),
('ff989521-8ede-4c05-b65c-9386cf975017', 'e9acb7fa-3e15-4c20-8d56-911ff69aaf7d', '6c5e78fc-9027-4b34-aa2f-e470409fc26a', 'member'),

-- Inkoop8: Willy Huyberts, Frank van den Berg
('ad9f04fa-1ea7-4c8e-a4bf-9995dfedf561', '481d85fd-ff8f-4550-855b-5b0f2dfa4744', '6c5e78fc-9027-4b34-aa2f-e470409fc26a', 'member'),
('d9ac0d5a-3dce-4f5e-9bb0-cb5ec8047133', '481d85fd-ff8f-4550-855b-5b0f2dfa4744', '6c5e78fc-9027-4b34-aa2f-e470409fc26a', 'member'),

-- Inkoop9: Alwin van Beek, Thijs van den Voort (tijs)
('c7a101c4-594d-414a-aedb-5d7e8d31150a', '77f58816-7c69-49ef-866e-40cae24d7093', '6c5e78fc-9027-4b34-aa2f-e470409fc26a', 'member'),
('b0747a99-6009-4187-93b5-1fb61637230e', '77f58816-7c69-49ef-866e-40cae24d7093', '6c5e78fc-9027-4b34-aa2f-e470409fc26a', 'member'),

-- Inkoop10: Teun Daanen
('9aeb7947-e240-46c7-a279-c3d02ce1bf69', 'ba465b10-ace4-4982-8471-2fa0d4814374', '6c5e78fc-9027-4b34-aa2f-e470409fc26a', 'member'),

-- Inkoop11: Stan Cuppen
('18ae0532-7b19-4113-b24e-5166c57064d3', '59c6e4ef-ce0b-47ea-a9e8-f29d2ab19676', '6c5e78fc-9027-4b34-aa2f-e470409fc26a', 'member'),

-- Inkoop12: Han Vrolijks
('ed8e8adb-8857-45ef-8c2b-16d109c0480e', 'a620b20c-8638-4ba0-9fb2-793a9c1692df', '6c5e78fc-9027-4b34-aa2f-e470409fc26a', 'member'),

-- Inkoop13: Gerard van den Broek
('3c148762-41ac-4b4a-836b-b8dbd0aaba1f', 'f1068630-ffd6-4ff0-a14c-fa9dba9fea89', '6c5e78fc-9027-4b34-aa2f-e470409fc26a', 'member'),

-- Inkoop17: Ronnie van Grinsven
('c8e2543d-623e-4d64-bd1a-86d2ad0ab5e7', '693977a5-8eeb-48c4-8dee-cc8792abfb46', '6c5e78fc-9027-4b34-aa2f-e470409fc26a', 'member'),

-- Inkoop18: Toine Bos
('9f8a03b6-899d-4814-8891-db39932d4b1f', '6a6ba58e-0855-4d18-a6eb-8bfba74dd1fb', '6c5e78fc-9027-4b34-aa2f-e470409fc26a', 'member'),

-- Inkoop19: Tom van der Rijt
('7e1e9143-7433-4c0e-8bd8-ee0154e28090', '34f79530-27ab-4da5-98c4-534aa21cb27c', '6c5e78fc-9027-4b34-aa2f-e470409fc26a', 'member'),

-- Inkoop20: Sven Derks
('0a06cfec-3984-4afd-ad75-236e3b2e235e', '41ce40be-475d-41b1-930d-9e999f96617b', '6c5e78fc-9027-4b34-aa2f-e470409fc26a', 'member'),

-- Inkoop21: Tom Vervoort (tomv)
('c8c2155b-4eee-4345-bca2-f51feeed68c9', 'bd85a0fd-1717-4e94-852f-3513fb3e5c3c', '6c5e78fc-9027-4b34-aa2f-e470409fc26a', 'member'),

-- Inkoop22: Giel van Esch
('de070c86-55cc-40d6-9d50-6fc86eca1ce8', '858b02b4-2351-4591-86dc-472824c1d49a', '6c5e78fc-9027-4b34-aa2f-e470409fc26a', 'member'),

-- Inkoop23: Stijn Janssen
('c0a53397-a10b-4e64-81e7-3fec0e5e2c46', '6902dcb5-3b91-4e36-a2d0-826f0e718daa', '6c5e78fc-9027-4b34-aa2f-e470409fc26a', 'member')

ON CONFLICT DO NOTHING;