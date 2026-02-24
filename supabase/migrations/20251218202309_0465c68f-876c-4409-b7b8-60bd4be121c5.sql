
-- Insert WF_gebruiker rules for all Inkoop steps in K8 Facturen workflow
-- Start step: 8ebaa7da-2d39-420f-8790-fe269304b586

INSERT INTO step_rules (step_id, rule_order, condition_xpath, condition_operator, condition_value, compound_conditions, target_step_id)
VALUES
  -- Rule 3: Ellen -> Inkoop2
  ('8ebaa7da-2d39-420f-8790-fe269304b586', 3, '', '=', '', 
   '{"conditions": [{"xpath": "wf_gebruiker", "operator": "=", "value": "Ellen"}]}'::jsonb, 
   'da895899-408c-4743-ab8b-f09b2b5f1885'),
  
  -- Rule 4: Heidi -> Inkoop3
  ('8ebaa7da-2d39-420f-8790-fe269304b586', 4, '', '=', '', 
   '{"conditions": [{"xpath": "wf_gebruiker", "operator": "=", "value": "Heidi"}]}'::jsonb, 
   '3d133ab7-5a27-4d77-9837-99865bf46d47'),
  
  -- Rule 5: Jan -> Inkoop4
  ('8ebaa7da-2d39-420f-8790-fe269304b586', 5, '', '=', '', 
   '{"conditions": [{"xpath": "wf_gebruiker", "operator": "=", "value": "Jan"}]}'::jsonb, 
   'd922964f-19e3-4db4-9372-d20a024f1c84'),
  
  -- Rule 6: Joost -> Inkoop5
  ('8ebaa7da-2d39-420f-8790-fe269304b586', 6, '', '=', '', 
   '{"conditions": [{"xpath": "wf_gebruiker", "operator": "=", "value": "Joost"}]}'::jsonb, 
   'cd95a522-2e16-495b-9685-09b8d7a183f9'),
  
  -- Rule 7: Rane -> Inkoop6
  ('8ebaa7da-2d39-420f-8790-fe269304b586', 7, '', '=', '', 
   '{"conditions": [{"xpath": "wf_gebruiker", "operator": "=", "value": "Rane"}]}'::jsonb, 
   '74ea0e0e-967e-4306-bee9-975823761e2f'),
  
  -- Rule 8: Rick -> Inkoop7
  ('8ebaa7da-2d39-420f-8790-fe269304b586', 8, '', '=', '', 
   '{"conditions": [{"xpath": "wf_gebruiker", "operator": "=", "value": "Rick"}]}'::jsonb, 
   '1f6d0039-2549-4a87-a1f5-a3a9319983f6'),
  
  -- Rule 9: Willy -> Inkoop8
  ('8ebaa7da-2d39-420f-8790-fe269304b586', 9, '', '=', '', 
   '{"conditions": [{"xpath": "wf_gebruiker", "operator": "=", "value": "Willy"}]}'::jsonb, 
   'f7a95aab-a89f-44ce-8d08-809afeba5366'),
  
  -- Rule 10: Alwin -> Inkoop9
  ('8ebaa7da-2d39-420f-8790-fe269304b586', 10, '', '=', '', 
   '{"conditions": [{"xpath": "wf_gebruiker", "operator": "=", "value": "Alwin"}]}'::jsonb, 
   'a73af67d-663f-4af7-90b3-66ed743cd121'),
  
  -- Rule 11: Teun -> Inkoop10
  ('8ebaa7da-2d39-420f-8790-fe269304b586', 11, '', '=', '', 
   '{"conditions": [{"xpath": "wf_gebruiker", "operator": "=", "value": "Teun"}]}'::jsonb, 
   'e5f5d765-5f05-4779-92e9-26bbefeef389'),
  
  -- Rule 12: Stanc -> Inkoop11
  ('8ebaa7da-2d39-420f-8790-fe269304b586', 12, '', '=', '', 
   '{"conditions": [{"xpath": "wf_gebruiker", "operator": "=", "value": "Stanc"}]}'::jsonb, 
   '8769a5eb-28b9-40e0-af21-c50dfad741b4'),
  
  -- Rule 13: Han -> Inkoop12
  ('8ebaa7da-2d39-420f-8790-fe269304b586', 13, '', '=', '', 
   '{"conditions": [{"xpath": "wf_gebruiker", "operator": "=", "value": "Han"}]}'::jsonb, 
   '781f24ff-94de-418a-a26c-6ae3bbe48956'),
  
  -- Rule 14: Gerard -> Inkoop13
  ('8ebaa7da-2d39-420f-8790-fe269304b586', 14, '', '=', '', 
   '{"conditions": [{"xpath": "wf_gebruiker", "operator": "=", "value": "Gerard"}]}'::jsonb, 
   'afa8c210-bb7e-4ed8-b9e8-c7e73eace4f3'),
  
  -- Rule 15: Stijn -> Inkoop14
  ('8ebaa7da-2d39-420f-8790-fe269304b586', 15, '', '=', '', 
   '{"conditions": [{"xpath": "wf_gebruiker", "operator": "=", "value": "Stijn"}]}'::jsonb, 
   '3375daa0-da6e-4824-9125-30bf43f6aa6d'),
  
  -- Rule 16: Marcel -> Inkoop15
  ('8ebaa7da-2d39-420f-8790-fe269304b586', 16, '', '=', '', 
   '{"conditions": [{"xpath": "wf_gebruiker", "operator": "=", "value": "Marcel"}]}'::jsonb, 
   '7b7905b3-13b7-4dd7-bbad-550fefcc6d28'),
  
  -- Rule 17: Piet -> Inkoop16
  ('8ebaa7da-2d39-420f-8790-fe269304b586', 17, '', '=', '', 
   '{"conditions": [{"xpath": "wf_gebruiker", "operator": "=", "value": "Piet"}]}'::jsonb, 
   '37db740b-8cb4-4e01-910e-8d986206552f'),
  
  -- Rule 18: Ronnie -> Inkoop17
  ('8ebaa7da-2d39-420f-8790-fe269304b586', 18, '', '=', '', 
   '{"conditions": [{"xpath": "wf_gebruiker", "operator": "=", "value": "Ronnie"}]}'::jsonb, 
   'a2f464a8-f3ea-4915-8365-47f111f81df5'),
  
  -- Rule 19: Toine -> Inkoop18
  ('8ebaa7da-2d39-420f-8790-fe269304b586', 19, '', '=', '', 
   '{"conditions": [{"xpath": "wf_gebruiker", "operator": "=", "value": "Toine"}]}'::jsonb, 
   '637f4d8d-af57-4c70-b469-d6b78e4bca62'),
  
  -- Rule 20: Tom -> Inkoop19
  ('8ebaa7da-2d39-420f-8790-fe269304b586', 20, '', '=', '', 
   '{"conditions": [{"xpath": "wf_gebruiker", "operator": "=", "value": "Tom"}]}'::jsonb, 
   '2293d775-64d2-477c-b492-1adef11e269e'),
  
  -- Rule 21: Sven -> Inkoop20
  ('8ebaa7da-2d39-420f-8790-fe269304b586', 21, '', '=', '', 
   '{"conditions": [{"xpath": "wf_gebruiker", "operator": "=", "value": "Sven"}]}'::jsonb, 
   'db21bfcb-23bf-4958-8797-bb4bb292afb6'),
  
  -- Rule 22: Tomv -> Inkoop21
  ('8ebaa7da-2d39-420f-8790-fe269304b586', 22, '', '=', '', 
   '{"conditions": [{"xpath": "wf_gebruiker", "operator": "=", "value": "Tomv"}]}'::jsonb, 
   '4b355ae9-651c-4c37-bf49-9b202d729064'),
  
  -- Rule 23: Gied -> Inkoop22
  ('8ebaa7da-2d39-420f-8790-fe269304b586', 23, '', '=', '', 
   '{"conditions": [{"xpath": "wf_gebruiker", "operator": "=", "value": "Gied"}]}'::jsonb, 
   'bcdf826e-c999-4439-b9ab-739f9838a7d7'),
  
  -- Rule 24: Lars -> Inkoop23
  ('8ebaa7da-2d39-420f-8790-fe269304b586', 24, '', '=', '', 
   '{"conditions": [{"xpath": "wf_gebruiker", "operator": "=", "value": "Lars"}]}'::jsonb, 
   'f36ffada-8bb8-415e-bc50-940a7c3a9d2a');
