from pathlib import Path
import xml.etree.ElementTree as ET

# Each entry: ID, title, requirement, precondition, ordered action/result pairs.
# Expected results are design expectations, not observed execution results.
DATA = {
'authentication': ('Authentication Requirements', 'authentication.cy.js', [
('AUTH-01','Valid Login','REQ-AUTH-01','A valid account exists.', [('Open the login page.','Login form is visible.'),('Enter valid credentials and submit.','Dashboard is displayed and an authenticated session exists.')]),
('AUTH-02','Invalid Username','REQ-AUTH-02','Login page is available.', [('Enter an invalid username and valid password; submit.','Invalid credentials message appears; access is denied.')]),
('AUTH-03','Invalid Password','REQ-AUTH-02','A valid account exists.', [('Enter a valid username and incorrect password; submit.','Invalid credentials message appears; access is denied.')]),
('AUTH-04','Empty Credentials','REQ-AUTH-03','Login page is available.', [('Leave both fields empty and submit.','Required validation appears for both fields; login is prevented.')]),
('AUTH-05','Unauthorized Access','REQ-AUTH-04','No authenticated session exists.', [('Visit the protected recruitment page directly.','Authentication is required and protected records are not displayed.')]),
('AUTH-06','Successful Logout','REQ-AUTH-05','User is authenticated.', [('Open the profile menu and select Logout.','Login page appears.'),('Revisit the protected recruitment page.','Authentication is required.')]),
]),
'candidates': ('Candidate Management Requirements','candidates.cy.js',[
('CAN-01','Add Candidate with Valid Information','REQ-CAN-01','Authorized test instance; valid vacancy exists.', [('Open Recruitment > Candidates > Add.','Candidate form appears.'),('Enter unique valid candidate details and select a vacancy; save.','Candidate is saved successfully.'),('Search for and reopen the created candidate.','Saved information matches the entered values.')]),
('CAN-02','Add Candidate with Required Fields Only','REQ-CAN-01','Authorized test instance.', [('Open Add Candidate.','Candidate form appears.'),('Fill only mandatory fields with unique valid values; save.','Candidate is saved without requiring optional fields.'),('Reopen the record.','Mandatory values persist.')]),
('CAN-03','Missing First Name','REQ-CAN-02','Authorized test instance; Add Candidate form open.', [('Fill other mandatory fields but leave first name empty; submit.','First name validation appears and no candidate is saved.')]),
('CAN-04','Missing Last Name','REQ-CAN-02','Authorized test instance; Add Candidate form open.', [('Fill other mandatory fields but leave last name empty; submit.','Last name validation appears and no candidate is saved.')]),
('CAN-05','Missing Email','REQ-CAN-02','Authorized test instance; Add Candidate form open.', [('Fill other mandatory fields but leave email empty; submit.','Email validation appears and no candidate is saved.')]),
('CAN-06','Invalid Email','REQ-CAN-02','Authorized test instance; Add Candidate form open.', [('Enter valid names and email invalid-email; submit.','Email format validation appears and no candidate is saved.')]),
('CAN-07','Search Candidate by Name','REQ-CAN-03','A known candidate exists.', [('Open Candidates and select the known name using the supported search control.','Name is selected.'),('Click Search.','Matching candidate is displayed; results match the selected name.')]),
('CAN-08','Search Candidate by Vacancy','REQ-CAN-03','Known candidate is assigned to a known vacancy.', [('Select the vacancy filter and click Search.','Matching candidates appear and displayed vacancies match the selection.')]),
('CAN-09','Filter Candidates by Status','REQ-CAN-04','Known candidate has a supported status.', [('Select that status and click Search.','Returned candidates have the selected status; known matching candidate appears.')]),
('CAN-10','Search Nonexistent Candidate','REQ-CAN-03','Unique nonexistent candidate name is available.', [('Enter the nonexistent name in the search control.','No matching suggestion is shown, or the name is accepted as a search input.'),('If free-text search is supported, submit the search.','No matching records are returned; otherwise the unsupported free-text selection is prevented.')]),
('CAN-11','View Candidate Details','REQ-CAN-05','Known candidate with recorded expected values exists.', [('Locate the candidate and open its details.','Displayed name, email and applicable vacancy match the known record.')]),
('CAN-12','Update Candidate Information','REQ-CAN-06','Authorized test instance; test-owned candidate exists.', [('Open the candidate and enable editing if required.','Editable fields are available.'),('Change an editable field to a unique valid value; save.','Update succeeds and new value is displayed.')]),
('CAN-13','Candidate Data Persistence','REQ-CAN-06','Authorized test instance; test-owned candidate exists.', [('Update an editable field and save.','Save succeeds.'),('Navigate away, search for the record and reopen it.','Updated value persists after reopening.')]),
('CAN-14','Upload Valid Application Document','REQ-CAN-07','Authorized test instance; test-owned candidate and permitted small sample document exist.', [('Attach the permitted document and save.','Upload/save succeeds.'),('Reopen the candidate.','Attachment name is displayed and the document is available where supported.')]),
('CAN-15','Upload Unsupported Document Type','REQ-CAN-07','Authorized test instance; prohibited file extension confirmed from target rules.', [('Attempt to attach a harmless file of the prohibited type.','File is rejected with appropriate validation and is not persisted.')]),
('CAN-16','Candidate Field Length Boundary','REQ-CAN-02','Authorized test instance; first-name maximum length L confirmed from target requirements.', [('Enter a valid name of length L with other valid mandatory data; save.','Valid boundary value is accepted.'),('In a new form attempt a name of length L+1.','Over-limit input is prevented or rejected according to the confirmed rule; no over-limit value is persisted.')]),
]),
'vacancies': ('Vacancy Management Requirements','vacancies.cy.js',[
('VAC-01','Create Valid Vacancy','REQ-VAC-01','Authorized test instance; valid job title and hiring manager exist.', [('Open Recruitment > Vacancies > Add.','Vacancy form appears.'),('Enter unique valid vacancy details and save.','Vacancy is created.'),('Search and reopen the vacancy.','Saved data matches entered values.')]),
('VAC-02','Create Vacancy with Required Fields Only','REQ-VAC-01','Authorized test instance; valid job title and hiring manager exist.', [('Fill mandatory vacancy fields only and save.','Vacancy is created with supported defaults for optional fields.')]),
('VAC-03','Missing Vacancy Name','REQ-VAC-02','Authorized test instance; Add Vacancy form open.', [('Fill other mandatory fields, leave vacancy name empty and submit.','Required validation appears and no vacancy is created.')]),
('VAC-04','Missing Job Title','REQ-VAC-02','Authorized test instance; Add Vacancy form open.', [('Fill other mandatory fields, leave job title unselected and submit.','Required validation appears and no vacancy is created.')]),
('VAC-05','Missing Hiring Manager','REQ-VAC-02','Authorized test instance; Add Vacancy form open.', [('Fill other mandatory fields, leave hiring manager empty and submit.','Required validation appears and no vacancy is created.')]),
('VAC-06','Invalid Position Count','REQ-VAC-02','Authorized test instance; Add Vacancy form open.', [('Fill valid mandatory fields and enter a nonnumeric position count; submit.','Invalid count is prevented or rejected; no invalid value is saved.')]),
('VAC-07','Search Vacancy','REQ-VAC-03','Known vacancy exists.', [('Select the known vacancy using supported search criteria and click Search.','Matching vacancy is displayed.')]),
('VAC-08','Edit Vacancy','REQ-VAC-04','Authorized test instance; test-owned vacancy exists.', [('Open the vacancy and update its description; save.','Update succeeds and new description is displayed.')]),
('VAC-09','Vacancy Data Persistence','REQ-VAC-04','Authorized test instance; test-owned vacancy exists.', [('Update the vacancy description and save.','Save succeeds.'),('Navigate away and reopen the vacancy.','Updated description persists.')]),
('VAC-10','Activate Vacancy','REQ-VAC-05','Authorized test instance; inactive test-owned vacancy exists.', [('Open the vacancy, enable its active setting and save.','Vacancy is active.'),('Reopen the vacancy.','Active setting persists.')]),
('VAC-11','Deactivate Vacancy','REQ-VAC-05','Authorized test instance; active test-owned vacancy exists.', [('Open the vacancy, disable its active setting and save.','Vacancy becomes inactive.'),('Reopen the vacancy.','Inactive setting persists.')]),
('VAC-12','Delete Test-Owned Vacancy','REQ-VAC-06','Authorized test instance; disposable vacancy with no dependent records exists; deletion is supported.', [('Locate the exact test-owned vacancy and select Delete.','Confirmation appears.'),('Confirm deletion and search for the vacancy.','Deletion succeeds and the record is absent.')]),
]),
'recruitment-workflow': ('Recruitment Workflow Requirements','recruitment-workflow.cy.js',[
('REC-01','Shortlist Candidate','REQ-REC-01','Authorized test instance; test-owned candidate in an eligible initial status exists.', [('Open candidate and select Shortlist.','Shortlist action is available.'),('Complete required details and confirm.','Candidate status becomes Shortlisted and persists on reopening.')]),
('REC-02','Schedule Interview','REQ-REC-02','Authorized test instance; shortlisted test-owned candidate and valid interviewer exist.', [('Open candidate and select Schedule Interview.','Interview form appears.'),('Enter valid title, interviewer, date and other mandatory details; save.','Interview is saved and candidate status reflects interview scheduling.')]),
('REC-03','Reject Candidate','REQ-REC-02','Authorized test instance; test-owned candidate in a rejectable status exists.', [('Select Reject and complete required details; confirm.','Candidate status becomes Rejected.'),('Reopen candidate.','Rejected status persists.')]),
('REC-04','Mark Interview as Passed','REQ-REC-02','Authorized test instance; test-owned candidate has scheduled interview and pass action is supported.', [('Select Mark Interview Passed and confirm required details.','Candidate status reflects passed interview.')]),
('REC-05','Mark Interview as Failed','REQ-REC-02','Authorized test instance; separate test-owned candidate has scheduled interview and fail action is supported.', [('Select Mark Interview Failed and confirm required details.','Candidate status reflects failed interview.')]),
('REC-06','Verify Supported Status Transition Rules','REQ-REC-02','Authorized test instance; test-owned candidate and confirmed transition rules exist.', [('Open a candidate in the initial application status and inspect available actions.','Only actions permitted for this status are available.'),('Verify that a confirmed disallowed transition cannot be selected through the UI.','Disallowed transition is unavailable or prevented; candidate status is unchanged.')]),
])}

ROOT = Path(__file__).resolve().parent
if ROOT.name == 'scripts': ROOT = ROOT.parent
OUT = ROOT / 'documentation/testlink/test-cases'
OUT.mkdir(parents=True, exist_ok=True)

def add(parent, tag, value):
    ET.SubElement(parent, tag).text = str(value)

for filename, (spec, script, cases) in DATA.items():
    root = ET.Element('testcases')
    for cid, title, req, pre, steps in cases:
        case = ET.SubElement(root, 'testcase', {'name': f'{cid} - {title}'})
        add(case, 'summary', f'Verify {title.lower()}. Planned automation: cypress/e2e/{script}. Status: not executed.')
        add(case, 'preconditions', pre + (' Use synthetic test-owned data and clean up only records created by this test.' if filename != 'authentication' and 'Authorized test instance' in pre else ''))
        add(case, 'execution_type', 2)
        add(case, 'importance', 3 if cid in {'AUTH-01','AUTH-02','AUTH-03','AUTH-05','AUTH-06','CAN-01','CAN-06','CAN-12','CAN-13','VAC-01','VAC-09','VAC-12','REC-01','REC-02','REC-06'} else 2)
        ss = ET.SubElement(case, 'steps')
        for n,(action,result) in enumerate(steps,1):
            step = ET.SubElement(ss, 'step')
            for tag,value in [('step_number',n),('actions',action),('expectedresults',result),('execution_type',2)]: add(step,tag,value)
        rr = ET.SubElement(ET.SubElement(case,'requirements'),'requirement')
        add(rr,'req_spec_title',spec); add(rr,'doc_id',req)
    ET.indent(root, space='    ')
    path = OUT / f'{filename}.xml'
    ET.ElementTree(root).write(path, encoding='utf-8', xml_declaration=False)
    assert len(ET.parse(path).getroot().findall('testcase')) == len(cases)
    print(f'{path.name}: {len(cases)} test cases generated')
print('Total:',sum(len(v[2]) for v in DATA.values()))
