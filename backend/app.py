from flask import Flask, request, jsonify
from flask_cors import CORS
import requests
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
import io
from flask import Flask, request, jsonify, send_file
from reportlab.lib.pagesizes import A4, letter
from reportlab.lib.units import inch
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_LEFT, TA_CENTER
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
from reportlab.lib import colors
from reportlab.pdfgen import canvas
import io
from datetime import datetime

app = Flask(__name__)
CORS(app)  # Allow frontend to call backend

OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions"
API_KEY = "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"  # Get from openrouter.ai
MODEL = "tngtech/deepseek-r1t2-chimera:free"  # Back to original model

def call_ai(prompt):
    headers = {
        "Authorization": f"Bearer {API_KEY}",
        "Content-Type": "application/json"
    }
    data = {
        "model": MODEL,
        "messages": [{"role": "user", "content": prompt}]
    }
    try:
        response = requests.post(OPENROUTER_API_URL, headers=headers, json=data)
        if response.status_code == 200:
            return response.json()['choices'][0]['message']['content']
        else:
            error_data = response.json() if response.headers.get('content-type', '').startswith('application/json') else {}
            error_msg = error_data.get('error', {}).get('message', f'HTTP {response.status_code}')
            print(f"API Error: {error_msg}")
            return f"Error: {error_msg}"
    except Exception as e:
        print(f"Request failed: {str(e)}")
        return f"Error: Request failed - {str(e)}"



@app.route('/generate_resume_pdf', methods=['POST'])
def generate_resume_pdf():
    data = request.json
    template = data.get('template', 'classic')
    
    buffer = io.BytesIO()
    
    if template == 'classic':
        generate_classic_resume(buffer, data)
    elif template == 'modern':
        generate_modern_resume(buffer, data)
    
    buffer.seek(0)
    return send_file(
        buffer,
        mimetype='application/pdf',
        as_attachment=True,
        download_name=f"{data.get('firstName', 'Resume')}_{data.get('lastName', '')}_Resume.pdf"
    )

def format_date(date_str):
    """Convert YYYY-MM to Month YYYY format"""
    if not date_str:
        return ''
    try:
        date_obj = datetime.strptime(date_str, '%Y-%m')
        return date_obj.strftime('%b %Y')
    except:
        return date_str


def generate_classic_resume(buffer, data):
    """Generate ATS-friendly Classic template"""
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=0.75*inch,
        leftMargin=0.75*inch,
        topMargin=0.75*inch,
        bottomMargin=0.75*inch
    )
    
    story = []
    styles = getSampleStyleSheet()
    
    # Custom styles
    name_style = ParagraphStyle(
        'CustomName',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=colors.black,
        spaceAfter=6,
        alignment=TA_CENTER,
        fontName='Helvetica-Bold'
    )
    
    contact_style = ParagraphStyle(
        'ContactInfo',
        parent=styles['Normal'],
        fontSize=10,
        textColor=colors.HexColor('#333333'),
        alignment=TA_CENTER,
        spaceAfter=12
    )
    
    section_header_style = ParagraphStyle(
        'SectionHeader',
        parent=styles['Heading2'],
        fontSize=12,
        textColor=colors.black,
        spaceAfter=8,
        spaceBefore=12,
        fontName='Helvetica-Bold'
    )
    
    body_style = ParagraphStyle(
        'BodyText',
        parent=styles['Normal'],
        fontSize=10,
        textColor=colors.HexColor('#333333'),
        spaceAfter=6,
        leading=14
    )
    
    bold_style = ParagraphStyle(
        'BoldText',
        parent=styles['Normal'],
        fontSize=10,
        textColor=colors.black,
        fontName='Helvetica-Bold',
        spaceAfter=2,
        leading=14
    )
    
    # Name
    name = f"{data.get('firstName', 'FIRST')} {data.get('lastName', 'LAST')}".strip().upper()
    story.append(Paragraph(name, name_style))
    
    # Contact Info - Line 1
    contact_parts = []
    if data.get('phone'):
        contact_parts.append(data['phone'])
    if data.get('email'):
        contact_parts.append(data['email'])
    
    if contact_parts:
        story.append(Paragraph(' • '.join(contact_parts), contact_style))
    
    # Contact Info - Line 2
    link_parts = []
    if data.get('linkedin'):
        link_parts.append('LinkedIn')
    if data.get('github'):
        link_parts.append('GitHub')
    
    if link_parts:
        story.append(Paragraph(' • '.join(link_parts), contact_style))
    
    story.append(Spacer(1, 0.1*inch))
    
    # Education
    if data.get('education') and any(edu.get('institution') for edu in data['education']):
        story.append(Paragraph('<u>Education</u>', section_header_style))
        for edu in data['education']:
            if edu.get('institution'):
                story.append(Paragraph(f"<b>{edu['institution']}</b>", bold_style))
                
                # Degree and field
                degree_parts = []
                if edu.get('degree'):
                    degree_parts.append(edu['degree'])
                if edu.get('field'):
                    degree_parts.append(f"in {edu['field']}")
                if edu.get('gpa'):
                    degree_parts.append(f"| CGPA: {edu['gpa']}")
                
                if degree_parts:
                    story.append(Paragraph(' '.join(degree_parts), body_style))
                
                if edu.get('location'):
                    story.append(Paragraph(edu['location'], body_style))
                
                story.append(Spacer(1, 0.08*inch))
    
    # Experience
    if data.get('experience') and any(exp.get('company') for exp in data['experience']):
        story.append(Paragraph('<u>Experience</u>', section_header_style))
        for exp in data['experience']:
            if exp.get('company'):
                story.append(Paragraph(f"<b>{exp['company']}</b>", bold_style))
                
                # Position and dates
                position_parts = []
                if exp.get('position'):
                    position_parts.append(exp['position'])
                
                date_range = ''
                if exp.get('startDate') or exp.get('endDate'):
                    start = format_date(exp.get('startDate', ''))
                    end = format_date(exp.get('endDate', '')) if exp.get('endDate') else 'Present'
                    date_range = f"{start} – {end}" if start else end
                
                if date_range:
                    position_parts.append(f"• {date_range}")
                
                if position_parts:
                    story.append(Paragraph(' '.join(position_parts), body_style))
                
                if exp.get('location'):
                    story.append(Paragraph(exp['location'], body_style))
                
                # Responsibilities
                if exp.get('responsibilities'):
                    for resp in exp['responsibilities']:
                        if resp and resp.strip():
                            story.append(Paragraph(f"• {resp}", body_style))
                
                story.append(Spacer(1, 0.08*inch))
    
    # Projects
    if data.get('projects') and any(proj.get('name') for proj in data['projects']):
        story.append(Paragraph('<u>Projects</u>', section_header_style))
        for proj in data['projects']:
            if proj.get('name'):
                # Project name and tech
                project_parts = [f"<b>{proj['name']}</b>"]
                if proj.get('technologies'):
                    project_parts.append(f"| {proj['technologies']}")
                if proj.get('link'):
                    project_parts.append(f"| {proj['link']}")
                
                story.append(Paragraph(' '.join(project_parts), bold_style))
                
                # Description
                if proj.get('description'):
                    for desc in proj['description']:
                        if desc and desc.strip():
                            story.append(Paragraph(f"• {desc}", body_style))
                
                story.append(Spacer(1, 0.08*inch))
    
    # Technical Skills
    if data.get('skills'):
        skills = data['skills']
        has_skills = any([skills.get('technical'), skills.get('frameworks'), skills.get('tools')])
        
        if has_skills:
            story.append(Paragraph('<u>Technical Skills</u>', section_header_style))
            
            if skills.get('technical'):
                story.append(Paragraph(f"<b>Languages:</b> {skills['technical']}", body_style))
            if skills.get('frameworks'):
                story.append(Paragraph(f"<b>Frameworks:</b> {skills['frameworks']}", body_style))
            if skills.get('tools'):
                story.append(Paragraph(f"<b>Tools:</b> {skills['tools']}", body_style))
            
            story.append(Spacer(1, 0.08*inch))
    
    # Certifications
    if data.get('certifications') and any(cert.get('name') for cert in data['certifications']):
        story.append(Paragraph('<u>Certifications</u>', section_header_style))
        for cert in data['certifications']:
            if cert.get('name'):
                cert_parts = [f"<b>{cert['name']}</b>"]
                if cert.get('issuer'):
                    cert_parts.append(f"| {cert['issuer']}")
                if cert.get('date'):
                    cert_parts.append(f"| {format_date(cert['date'])}")
                
                story.append(Paragraph(' '.join(cert_parts), body_style))
        
        story.append(Spacer(1, 0.08*inch))
    
    # Leadership / Extracurricular (NEW - directly from leadership array)
    if data.get('leadership') and any(item.strip() for item in data['leadership']):
        story.append(Paragraph('<u>Leadership / Extracurricular</u>', section_header_style))
        for item in data['leadership']:
            if item and item.strip():
                story.append(Paragraph(item, body_style))
        
        story.append(Spacer(1, 0.08*inch))
    
    # Build PDF
    doc.build(story)


def generate_modern_resume(buffer, data):
    """Generate Modern template PDF (matching user's resume format)"""
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=0.75*inch,
        leftMargin=0.75*inch,
        topMargin=0.75*inch,
        bottomMargin=0.75*inch
    )
    
    story = []
    styles = getSampleStyleSheet()
    
    # Custom styles for modern template
    name_style = ParagraphStyle(
        'Name',
        fontName='Helvetica-Bold',
        fontSize=18,
        textColor=colors.black,
        spaceAfter=5,
        alignment=TA_LEFT,
        leading=22
    )
    
    contact_style = ParagraphStyle(
        'Contact',
        fontName='Helvetica',
        fontSize=9,
        textColor=colors.HexColor('#333333'),
        spaceAfter=2,
        alignment=TA_LEFT,
        leading=12
    )
    
    section_header_style = ParagraphStyle(
        'SectionHeader',
        fontName='Helvetica-Bold',
        fontSize=11,
        textColor=colors.black,
        spaceAfter=8,
        spaceBefore=14,
        leading=13
    )
    
    body_style = ParagraphStyle(
        'Body',
        fontName='Helvetica',
        fontSize=9.5,
        textColor=colors.HexColor('#333333'),
        spaceAfter=3,
        leading=13
    )
    
    bold_style = ParagraphStyle(
        'Bold',
        fontName='Helvetica-Bold',
        fontSize=10,
        textColor=colors.black,
        spaceAfter=2,
        leading=13
    )
    
    # Name
    name = f"{data.get('firstName', 'FIRST')} {data.get('lastName', 'LAST')}".strip().upper()
    story.append(Paragraph(name, name_style))
    
    # Contact Info - Line 1
    contact_parts_1 = []
    if data.get('phone'):
        contact_parts_1.append(data['phone'])
    if data.get('email'):
        contact_parts_1.append(data['email'])
    
    if contact_parts_1:
        story.append(Paragraph(' • '.join(contact_parts_1), contact_style))
    
    # Contact Info - Line 2
    contact_parts_2 = []
    if data.get('linkedin'):
        contact_parts_2.append('LinkedIn')
    if data.get('github'):
        contact_parts_2.append('GitHub')
    
    if contact_parts_2:
        story.append(Paragraph(' • '.join(contact_parts_2), contact_style))
    
    story.append(Spacer(1, 0.1*inch))
    
    # Education
    if data.get('education') and any(edu.get('institution') for edu in data['education']):
        story.append(Paragraph('Education', section_header_style))
        for edu in data['education']:
            if edu.get('institution'):
                # Institution and dates on same line using Table
                date_range = ''
                if edu.get('startDate') or edu.get('endDate'):
                    start = format_date(edu.get('startDate', '')) or '----'
                    end = format_date(edu.get('endDate', '')) or '(Expected)'
                    date_range = f"{start} – {end}"
                
                if date_range:
                    table_data = [[
                        Paragraph(f"<b>{edu['institution']}</b>", bold_style),
                        Paragraph(date_range, contact_style)
                    ]]
                    
                    table = Table(table_data, colWidths=[4.5*inch, 1.5*inch])
                    table.setStyle(TableStyle([
                        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
                        ('ALIGN', (1, 0), (1, 0), 'RIGHT'),
                    ]))
                    story.append(table)
                else:
                    story.append(Paragraph(f"<b>{edu['institution']}</b>", bold_style))
                
                # Degree and field
                if edu.get('degree') and edu.get('field'):
                    story.append(Paragraph(f"{edu['degree']} in {edu['field']}", body_style))
                
                if edu.get('gpa'):
                    story.append(Paragraph(f"CGPA: {edu['gpa']}", body_style))
                
                story.append(Spacer(1, 0.08*inch))
    
    # Experience
    if data.get('experience') and any(exp.get('company') for exp in data['experience']):
        story.append(Paragraph('Experience', section_header_style))
        for exp in data['experience']:
            if exp.get('company'):
                date_range = ''
                if exp.get('startDate') or exp.get('endDate'):
                    start = format_date(exp.get('startDate', ''))
                    end = format_date(exp.get('endDate', '')) if exp.get('endDate') else 'Present'
                    date_range = f"{start} – {end}" if start else end
                
                if date_range:
                    table_data = [[
                        Paragraph(f"<b>{exp['company']}</b>", bold_style),
                        Paragraph(date_range, contact_style)
                    ]]
                    
                    table = Table(table_data, colWidths=[4.5*inch, 1.5*inch])
                    table.setStyle(TableStyle([
                        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
                        ('ALIGN', (1, 0), (1, 0), 'RIGHT'),
                    ]))
                    story.append(table)
                else:
                    story.append(Paragraph(f"<b>{exp['company']}</b>", bold_style))
                
                if exp.get('position'):
                    story.append(Paragraph(exp['position'], body_style))
                
                if exp.get('location'):
                    story.append(Paragraph(exp['location'], body_style))
                
                # Responsibilities
                if exp.get('responsibilities'):
                    for resp in exp['responsibilities']:
                        if resp and resp.strip():
                            story.append(Paragraph(f"• {resp}", body_style))
                
                story.append(Spacer(1, 0.08*inch))
    
    # Projects
    if data.get('projects') and any(proj.get('name') for proj in data['projects']):
        story.append(Paragraph('Projects', section_header_style))
        for proj in data['projects']:
            if proj.get('name'):
                project_parts = [f"<b>{proj['name']}</b>"]
                if proj.get('technologies'):
                    project_parts.append(f"| {proj['technologies']}")
                if proj.get('link'):
                    project_parts.append(f"| {proj['link']}")
                
                story.append(Paragraph(' '.join(project_parts), bold_style))
                
                if proj.get('description'):
                    for desc in proj['description']:
                        if desc and desc.strip():
                            story.append(Paragraph(f"• {desc}", body_style))
                
                story.append(Spacer(1, 0.08*inch))
    
    # Technical Skills
    if data.get('skills'):
        skills = data['skills']
        has_skills = any([skills.get('technical'), skills.get('frameworks'), skills.get('tools')])
        
        if has_skills:
            story.append(Paragraph('Technical Skills', section_header_style))
            
            if skills.get('technical'):
                story.append(Paragraph(f"<b>Languages:</b> {skills['technical']}", body_style))
            if skills.get('tools'):
                story.append(Paragraph(f"<b>Tools:</b> {skills['tools']}", body_style))
            if skills.get('frameworks'):
                story.append(Paragraph(f"<b>Frameworks:</b> {skills['frameworks']}", body_style))
            
            story.append(Spacer(1, 0.08*inch))
    
    # Certifications
    if data.get('certifications') and any(cert.get('name') for cert in data['certifications']):
        story.append(Paragraph('Certifications', section_header_style))
        for cert in data['certifications']:
            if cert.get('name'):
                cert_parts = [f"<b>{cert['name']}</b>"]
                if cert.get('issuer'):
                    cert_parts.append(f"| {cert['issuer']}")
                if cert.get('date'):
                    cert_parts.append(f"| {format_date(cert['date'])}")
                
                story.append(Paragraph(' '.join(cert_parts), body_style))
        
        story.append(Spacer(1, 0.08*inch))
    
    # Leadership / Extracurricular
    if data.get('leadership') and any(item.strip() for item in data['leadership']):
        story.append(Paragraph('Leadership / Extracurricular', section_header_style))
        for item in data['leadership']:
            if item and item.strip():
                story.append(Paragraph(item, body_style))
        
        story.append(Spacer(1, 0.08*inch))
    
    # Build PDF
    doc.build(story)


@app.route('/enhance_resume', methods=['POST'])
def enhance_resume():
    data = request.json
    bullets = data.get('bullets', '')
    
    # Enhanced prompt for better AI suggestions
    prompt = f"""You are a professional resume writer and career coach. Analyze and enhance the following resume bullet point(s) to make them more impactful and ATS-friendly.

Guidelines:
- Use strong action verbs
- Include quantifiable metrics where possible
- Highlight achievements and impact, not just responsibilities
- Keep it concise (1-2 lines per bullet)
- Use keywords relevant to the role
- Follow the STAR method (Situation, Task, Action, Result) when applicable

Original text:
{bullets}

Provide 2-3 enhanced versions with different emphases (metrics-focused, achievement-focused, skill-focused):"""
    
    try:
        enhanced = call_ai(prompt)
        return jsonify({'enhanced': enhanced})
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/match_jd', methods=['POST'])
def match_jd():
    data = request.json
    prompt = (
        "You are a professional job matching assistant with expertise in resume evaluation.\n"
        "Step 1: Check if the 'resume' text is a valid professional resume document. "
        "If not, respond that it's invalid and assign a 0% match score.\n"
        "Step 2: If valid, analyze the RESUME and JOB DESCRIPTION (JD) below:\n"
        f"Resume:\n\"\"\"\n{data['resume']}\n\"\"\"\n"
        f"Job Description:\n\"\"\"\n{data['jd']}\n\"\"\"\n"
        "Step 3: Provide a match score (0-100%) based on relevant skills, experience, and job titles matching.\n"
        "Step 4: Assign a descriptive label:\n"
        "- 90-100%: Perfect Match\n"
        "- 80-89%: Good Match\n"
        "- 60-79%: Decent Match\n"
        "- 50-59%: Needs Improvement\n"
        "- Below 50%: Poor Match\n"
        "Step 5: Give 5-8 specific, actionable points on how the candidate can improve the resume to better fit the JD, focusing on relevance. and let the candidate know if they are a good match for the role or not. Give the feedback in detail. Mention the candidate's strengths and weaknesses.And suggest the field/role they should try for\n"
        "Step 6: Output ONLY this JSON format:\n"
    "{\n"
    "  \"valid_resume\": true/false,\n"
    "  \"score\": integer (0-100),\n"
    "  \"label\": string,\n"
    "  \"feedback\": array of strings\n"
    "}\n"
    )
    result = call_ai(prompt)
    return jsonify({'result': result})



@app.route('/generate_aptitude', methods=['GET'])
def generate_aptitude():
    prompt = """
Generate exactly 15 MCQ aptitude questions covering: Quantitative Aptitude, Logical Reasoning, Verbal Reasoning, Spatial Aptitude, and Non-Verbal Reasoning.
These should be standard questions asked in MNC aptitude tests (Google, Amazon, Microsoft, TCS, Infosys, Cognizant, etc.).

CRITICAL: Output ONLY a valid JSON array, no markdown, no code blocks, no additional text.

Each object MUST have exactly these fields:
- "question": (string) the question text
- "options": (array of exactly 4 strings) the answer choices
- "answer": (string) the correct option text (not letter, the actual text)
- "explanation": (string) step-by-step explanation of how to solve it

Example format:
[
  {
    "question": "If x + 5 = 12, what is x?",
    "options": ["5", "7", "12", "17"],
    "answer": "7",
    "explanation": "Step 1: Subtract 5 from both sides: x + 5 - 5 = 12 - 5. Step 2: Simplify: x = 7."
  }
]

Generate 15 such questions with varying difficulty levels.
"""
    
    questions = call_ai(prompt)
    
    # Clean up response - remove markdown code blocks
    questions = questions.replace('``````', '').strip()
    
    # Log for debugging
    print("Raw AI response:", questions)
    
    return jsonify({'questions': questions})


@app.route('/check_aptitude', methods=['POST'])
def check_aptitude():
    data = request.json
    user_answers = data.get('answers', {})
    questions = data.get('questions', [])
    
    # Build detailed comparison
    results = []
    
    for i, q in enumerate(questions):
        user_answer = user_answers.get(str(i), 'Not Attempted')
        correct_answer = q.get('answer', '')
        explanation = q.get('explanation', 'No explanation available')
        
        is_correct = user_answer == correct_answer
        
        results.append({
            'question_num': i + 1,
            'question': q.get('question', ''),
            'your_answer': user_answer,
            'correct_answer': correct_answer,
            'is_correct': is_correct,
            'explanation': explanation
        })
    
    correct_count = sum(1 for r in results if r['is_correct'])
    
    return jsonify({
        'results': results,
        'score': f"{correct_count}/10",
        'percentage': (correct_count/10)*100
    })


@app.route('/generate_interview_questions', methods=['POST'])
def generate_interview_questions():
    data = request.json
    type_ = data['type']
    role = data.get('role', '')
    count = data.get('count', 1)  # Default to 1 question
    
    # Handle different interview types
    if type_ == 'Technical':
        if not role:
            return jsonify({'error': 'Role is required for technical interviews'}), 400
        
        prompt = f"""
        Generate exactly {count} technical interview question(s) for the {role} role, designed for FRESHERS with limited professional experience.
        
        CRITICAL RULES - FOLLOW STRICTLY:
        1. Ask CONCEPTUAL questions that test UNDERSTANDING, NOT coding challenges
        2. DO NOT ask candidates to "write a function", "implement code", "write a program", or "code a solution"
        3. Questions must be answerable through VERBAL EXPLANATION only
        4. Use question starters like: "What is...", "Explain...", "What's the difference between...", "How does... work?", "Why do we use..."
        5. Keep questions SHORT - maximum 1-2 sentences
        6. Difficulty level: EASY - test basic fundamentals only
        7. Topics: fundamental programming concepts, basic data structures, simple system design, technology basics, tools and frameworks
        
        GOOD QUESTION EXAMPLES (Use these as reference):
        - "What is the difference between a stack and a queue?"
        - "Can you explain what an API is and why it's useful?"
        - "What is object-oriented programming?"
        - "Explain the difference between SQL and NoSQL databases"
        - "What is Git and why is version control important?"
        - "How does HTTP protocol work?"
        - "What is the purpose of an index in a database?"
        - "Explain what RESTful API means"
        - "What's the difference between frontend and backend development?"
        - "What is a variable and why do we use them in programming?"
        
        BAD QUESTION EXAMPLES (NEVER generate these):
        - "Write a Python function to find duplicates in a list"
        - "Implement a binary search algorithm"
        - "Code a solution to reverse a linked list"
        - "Write a program that sorts an array"
        - "Implement a function to detect cycles in a graph"
        
        Context: Candidate background includes {role}, AI/ML projects, web development, API integrations, and academic projects.
        Target companies: MNCs like Google, Amazon, TCS, Infosys, Wipro.
        
        Output ONLY a valid JSON array of question strings. No markdown, no code blocks, no additional text.
        Format: ["Question 1"]
        """
    
    elif type_ == 'Behavioral':
        prompt = f"""
        Generate exactly {count} behavioral interview question(s) for FRESHERS with limited work experience.
        
        FOCUS AREAS:
        - Academic projects and group assignments
        - Team collaboration in college projects
        - Internship experiences (if applicable)
        - Problem-solving during projects
        - Learning new technologies for assignments
        - Handling challenges in team settings
        - Time management with multiple deadlines
        - Leadership in student activities
        
        QUESTION STYLE:
        - Keep SHORT (1-2 sentences maximum)
        - Use "Tell me about a time...", "Describe a situation...", "How did you handle..."
        - Make questions answerable based on student/academic experiences
        - Avoid requiring years of professional work experience
        
        GOOD EXAMPLES:
        - "Tell me about a time when you faced a challenge in a team project. How did you handle it?"
        - "Describe a situation where you had to learn a new technology quickly for a project"
        - "Have you ever disagreed with a teammate during a project? How did you resolve it?"
        - "Tell me about a project that didn't go as planned. What did you learn?"
        - "Describe a time when you had to manage multiple deadlines"
        - "How do you handle constructive criticism?"
        
        Target companies: MNCs like Google, Amazon, TCS.
        
        Output ONLY a valid JSON array of question strings. No markdown, no explanations.
        Format: ["Question 1"]
        """
    
    elif type_ == 'HR':
        prompt = f"""
        Generate exactly {count} HR interview question(s) for FRESHERS and entry-level candidates.
        
        FOCUS AREAS:
        - Career aspirations and goals
        - Motivation for choosing this field
        - Understanding of the role
        - Strengths and areas for growth
        - Company interest and cultural fit
        - Work style and preferences
        - Future plans and learning goals
        
        QUESTION STYLE:
        - Keep SHORT (1 sentence)
        - Friendly and conversational tone
        - Suitable for candidates with minimal work experience
        - Focus on attitude, motivation, and potential
        
        GOOD EXAMPLES:
        - "Why did you choose to pursue a career in software development?"
        - "What interests you most about this role?"
        - "Where do you see yourself in 3 years?"
        - "What are your greatest strengths as a team member?"
        - "Why do you want to work for our company?"
        - "How do you stay updated with new technologies?"
        - "What motivates you to perform your best?"
        - "Tell me about yourself and your background"
        
        Target companies: MNCs like Google, Amazon, TCS.
        
        Output ONLY a valid JSON array of question strings. No markdown, no explanations.
        Format: ["Question 1"]
        """
    
    else:
        return jsonify({'error': 'Invalid interview type'}), 400
    
    # Call AI to generate questions
    questions = call_ai(prompt)
    
    # Clean up the response - remove markdown code blocks if present
    questions = questions.replace('``````', '').strip()
    
    # Try to parse as JSON first
    try:
        import json
        questions_list = json.loads(questions)
        if isinstance(questions_list, list):
            return jsonify({'questions': questions_list})
    except Exception as e:
        print(f"JSON parsing error: {e}")
        pass
    
    # Fallback: split by newline and clean up
    questions_list = [q.strip() for q in questions.split('\n') if q.strip()]
    return jsonify({'questions': questions_list})

    
@app.route('/analyze_interview', methods=['POST'])
def analyze_interview():
    data = request.json
    answer = data['answer']
    question = data['question']
    type_ = data.get('type', '')
    role = data.get('role', '')
    
    prompt = f"""
    Analyze this interview answer and provide structured feedback in PURE JSON format (no markdown, no code blocks).
    
    Question: {question}
    Answer: {answer}
    Interview Type: {type_}
    Role: {role}
    
    Provide feedback in this EXACT JSON structure:
    {{
      "content_analysis": "Brief analysis of the answer quality and relevance (2-3 sentences)",
      "delivery_score": {{
        "confidence": 7,
        "filler_words": "minimal/moderate/excessive",
        "clarity": "Brief clarity assessment"
      }},
      "confidence_suggestions": [
        "Practical tip 1",
        "Practical tip 2",
        "Practical tip 3"
      ],
      "example_answers": [
        "Example answer 1 showing better approach",
        "Example answer 2 with different angle",
        "Example answer 3 demonstrating confidence"
      ]
    }}
    
    Return ONLY the JSON object, nothing else.
    """
    
    feedback = call_ai(prompt)
    
    # Clean up the feedback to remove markdown code blocks if present
    feedback = feedback.replace('``````', '').strip()
    
    return jsonify({'feedback': feedback})


if __name__ == '__main__':
    app.run(debug=True, port=5000)