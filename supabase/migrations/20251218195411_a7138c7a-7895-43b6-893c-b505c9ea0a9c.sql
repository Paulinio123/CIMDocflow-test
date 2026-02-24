
-- Inkoop1: Thijs
INSERT INTO user_departments (user_id, department_id, company_id, role) VALUES
('b0747a99-6009-4187-93b5-1fb61637230e', '993aa949-1b4c-46e6-9d79-e00b123f6586', '6c5e78fc-9027-4b34-aa2f-e470409fc26a', 'member')
ON CONFLICT DO NOTHING;

-- Inkoop2: Ellen
INSERT INTO user_departments (user_id, department_id, company_id, role) VALUES
('76b92962-da0f-4ada-b5bb-3316019bb02c', '8b7ce92e-bf1b-4d30-9ab8-10b842ed11fd', '6c5e78fc-9027-4b34-aa2f-e470409fc26a', 'member')
ON CONFLICT DO NOTHING;

-- Inkoop3: Heidi
INSERT INTO user_departments (user_id, department_id, company_id, role) VALUES
('f7ca22df-eeeb-44d7-a8fb-ee960b056069', '6aa5d216-decc-4ff8-aa6a-3f6be550e25a', '6c5e78fc-9027-4b34-aa2f-e470409fc26a', 'member')
ON CONFLICT DO NOTHING;

-- Inkoop15: Marcel, Luuk
INSERT INTO user_departments (user_id, department_id, company_id, role) VALUES
('1f2823a8-4423-4616-a30f-b73b3418881a', '0c6bb959-040f-4e09-af02-9a6e107529d2', '6c5e78fc-9027-4b34-aa2f-e470409fc26a', 'member'),
('5283b51b-b693-4904-8329-ddd96c133d10', '0c6bb959-040f-4e09-af02-9a6e107529d2', '6c5e78fc-9027-4b34-aa2f-e470409fc26a', 'member')
ON CONFLICT DO NOTHING;

-- Inkoop16: Piet
INSERT INTO user_departments (user_id, department_id, company_id, role) VALUES
('c29dc409-7666-457e-bcca-7e5d8107f74e', '4994ceb5-bb14-42c4-9127-c74bf81f9fa4', '6c5e78fc-9027-4b34-aa2f-e470409fc26a', 'member')
ON CONFLICT DO NOTHING;
