
-- Reset export status for specific workflow instances by fileName
UPDATE workflow_instances 
SET 
  exported_to_docflowuit = false,
  exported_at = NULL
WHERE 
  document_data->>'fileName' IN (
    '10082296.pdf', '10082291.pdf', '10082290.pdf', '10082167.pdf', '10082348.pdf', 
    '10082350.pdf', '10082351.pdf', '10082462.pdf', '10082534.pdf', '10082762.pdf', 
    '10082784.pdf', '10082806.pdf', '10082813.pdf', '10082855.pdf', '10082878.pdf', 
    '10082879.pdf', '10082880.pdf', '10082881.pdf', '10083069.pdf', '10083061.pdf', 
    '10083696.pdf', '10083697.pdf', '10083698.pdf', '10083699.pdf', '10083818.pdf', 
    '10083816.pdf', '10083814.pdf', '10083815.pdf', '10083820.pdf', '10083822.pdf', 
    '10083821.pdf', '10083824.pdf', '10083865.pdf', '10083871.pdf', '10083872.pdf', 
    '10083873.pdf', '10083875.pdf', '10083895.pdf', '10083896.pdf', '10083897.pdf', 
    '10083898.pdf', '10083899.pdf', '10083904.pdf', '10083901.pdf', '10083902.pdf', 
    '10083907.pdf', '10083908.pdf', '10083909.pdf', '10083912.pdf', '10083911.pdf', 
    '10083910.pdf'
  )
  AND status = 'completed';
