
-- Create workflow "Kostenfacturen Werk B.V." for "De Boer B.V."
DO $$
DECLARE
  v_workflow_id UUID;
  v_company_id UUID := '965e4617-8908-45de-b6ef-41c75332fd55';
  v_dept_magazijn UUID;
  v_dept_administratie UUID;
  v_dept_werkplaats UUID;
  v_dept_winkel_jade UUID;
  v_dept_marketing UUID;
  v_dept_facilitair UUID;
  v_dept_ict UUID;
  v_dept_transport UUID;
  v_dept_garantie_dr UUID;
  v_dept_winkel_hazerswoude UUID;
  v_dept_go_hazerswoude UUID;
  v_dept_garantie_hzw UUID;
  v_dept_winkel_sneek UUID;
BEGIN
  -- Create the workflow
  INSERT INTO workflows (name, description, company_id, is_active)
  VALUES ('Kostenfacturen Werk B.V.', 'Workflow voor kostenfacturen', v_company_id, true)
  RETURNING id INTO v_workflow_id;

  -- Create departments
  INSERT INTO departments (name, description, workflow_id, company_id)
  VALUES ('Magazijn', 'Magazijn afdeling', v_workflow_id, v_company_id)
  RETURNING id INTO v_dept_magazijn;

  INSERT INTO departments (name, description, workflow_id, company_id)
  VALUES ('Administratie', 'Administratie afdeling', v_workflow_id, v_company_id)
  RETURNING id INTO v_dept_administratie;

  INSERT INTO departments (name, description, workflow_id, company_id)
  VALUES ('Werkplaats', 'Werkplaats afdeling', v_workflow_id, v_company_id)
  RETURNING id INTO v_dept_werkplaats;

  INSERT INTO departments (name, description, workflow_id, company_id)
  VALUES ('Winkel Jade', 'Winkel Jade afdeling', v_workflow_id, v_company_id)
  RETURNING id INTO v_dept_winkel_jade;

  INSERT INTO departments (name, description, workflow_id, company_id)
  VALUES ('Marketing', 'Marketing afdeling', v_workflow_id, v_company_id)
  RETURNING id INTO v_dept_marketing;

  INSERT INTO departments (name, description, workflow_id, company_id)
  VALUES ('Facilitair', 'Facilitair afdeling', v_workflow_id, v_company_id)
  RETURNING id INTO v_dept_facilitair;

  INSERT INTO departments (name, description, workflow_id, company_id)
  VALUES ('ICT', 'ICT afdeling', v_workflow_id, v_company_id)
  RETURNING id INTO v_dept_ict;

  INSERT INTO departments (name, description, workflow_id, company_id)
  VALUES ('Transport', 'Transport afdeling', v_workflow_id, v_company_id)
  RETURNING id INTO v_dept_transport;

  INSERT INTO departments (name, description, workflow_id, company_id)
  VALUES ('Garantie DR', 'Garantie DR afdeling', v_workflow_id, v_company_id)
  RETURNING id INTO v_dept_garantie_dr;

  INSERT INTO departments (name, description, workflow_id, company_id)
  VALUES ('Winkel Hazerswoude', 'Winkel Hazerswoude afdeling', v_workflow_id, v_company_id)
  RETURNING id INTO v_dept_winkel_hazerswoude;

  INSERT INTO departments (name, description, workflow_id, company_id)
  VALUES ('G.O Hazerswoude', 'G.O Hazerswoude afdeling', v_workflow_id, v_company_id)
  RETURNING id INTO v_dept_go_hazerswoude;

  INSERT INTO departments (name, description, workflow_id, company_id)
  VALUES ('Garantie HZW', 'Garantie HZW afdeling', v_workflow_id, v_company_id)
  RETURNING id INTO v_dept_garantie_hzw;

  INSERT INTO departments (name, description, workflow_id, company_id)
  VALUES ('Winkel Sneek', 'Winkel Sneek afdeling', v_workflow_id, v_company_id)
  RETURNING id INTO v_dept_winkel_sneek;

  -- Create workflow steps for each department
  INSERT INTO workflow_steps (step_name, description, step_type, step_order, workflow_id, department_id, requires_approval, position_x, position_y)
  VALUES 
    ('Magazijn', 'Goedkeuring door Magazijn', 'department', 1, v_workflow_id, v_dept_magazijn, true, 0, 150),
    ('Administratie', 'Goedkeuring door Administratie', 'department', 2, v_workflow_id, v_dept_administratie, true, 200, 150),
    ('Werkplaats', 'Goedkeuring door Werkplaats', 'department', 3, v_workflow_id, v_dept_werkplaats, true, 400, 150),
    ('Winkel Jade', 'Goedkeuring door Winkel Jade', 'department', 4, v_workflow_id, v_dept_winkel_jade, true, 600, 150),
    ('Marketing', 'Goedkeuring door Marketing', 'department', 5, v_workflow_id, v_dept_marketing, true, 800, 150),
    ('Facilitair', 'Goedkeuring door Facilitair', 'department', 6, v_workflow_id, v_dept_facilitair, true, 1000, 150),
    ('ICT', 'Goedkeuring door ICT', 'department', 7, v_workflow_id, v_dept_ict, true, 1200, 150),
    ('Transport', 'Goedkeuring door Transport', 'department', 8, v_workflow_id, v_dept_transport, true, 1400, 150),
    ('Garantie DR', 'Goedkeuring door Garantie DR', 'department', 9, v_workflow_id, v_dept_garantie_dr, true, 1600, 150),
    ('Winkel Hazerswoude', 'Goedkeuring door Winkel Hazerswoude', 'department', 10, v_workflow_id, v_dept_winkel_hazerswoude, true, 1800, 150),
    ('G.O Hazerswoude', 'Goedkeuring door G.O Hazerswoude', 'department', 11, v_workflow_id, v_dept_go_hazerswoude, true, 2000, 150),
    ('Garantie HZW', 'Goedkeuring door Garantie HZW', 'department', 12, v_workflow_id, v_dept_garantie_hzw, true, 2200, 150),
    ('Winkel Sneek', 'Goedkeuring door Winkel Sneek', 'department', 13, v_workflow_id, v_dept_winkel_sneek, true, 2400, 150);
    
  RAISE NOTICE 'Created workflow % with 13 departments and steps', v_workflow_id;
END $$;
