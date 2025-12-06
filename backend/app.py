from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import requests
import io
import json
import re
import os
from reportlab.lib.pagesizes import A4, letter
from reportlab.lib.units import inch
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_LEFT, TA_CENTER
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
from reportlab.lib import colors
from reportlab.pdfgen import canvas
from datetime import datetime
from werkzeug.utils import secure_filename
import base64


app = Flask(__name__)
CORS(app)  # Allow frontend to call backend

OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions"
API_KEY = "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"  # Get from openrouter.ai
MODEL = "tngtech/deepseek-r1t2-chimera:free"  # Back to original model

# Optional: separate OpenAI key for Whisper transcription (recommended)
OPENAI_API_KEY = os.environ.get("OPENAI_API_KEY", "")

def clean_ai_json_response(text: str):
    """
    Clean typical markdown/extra wrappers and try to parse JSON.
    Returns (parsed_json, raw_cleaned_text).
    If JSON parsing fails, parsed_json will be None.
    """
    if not isinstance(text, str):
        return None, text

    cleaned = text.strip()

    # Remove common markdown fences like ```json ... ```
    # Remove leading ```json / ``` / ```JSON
    cleaned = re.sub(r"^```[a-zA-Z]*\n", "", cleaned)
    # Remove trailing ```
    cleaned = re.sub(r"\n```$", "", cleaned)

    try:
        parsed = json.loads(cleaned)
        return parsed, cleaned
    except Exception:
        return None, cleaned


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
    name = f"{data.get('firstName', '')} {data.get('lastName', '')}".strip().upper()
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
        link_parts.append(f'<a href="{data["linkedin"]}">LinkedIn</a>')
    if data.get('github'):
        link_parts.append(f'<a href="{data["github"]}">GitHub</a>')
    if data.get('email'):
        link_parts.append(f'<a href="mailto:{data["email"]}">{data["email"]}</a>')

    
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
        link_parts.append(f'<a href="{data["linkedin"]}">LinkedIn</a>')
    if data.get('github'):
        link_parts.append(f'<a href="{data["github"]}">GitHub</a>')
    if data.get('email'):
        link_parts.append(f'<a href="mailto:{data["email"]}">{data["email"]}</a>')

    
    if link_parts:
        story.append(Paragraph(' • '.join(link_parts), contact_style))
    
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
    # Projects
    if data.get('projects') and any(proj.get('name') for proj in data['projects']):
        story.append(Paragraph('Projects', section_header_style))
        for proj in data['projects']:
            if proj.get('name'):

            # Project name + tech + clickable link
                project_parts = [f"<b>{proj['name']}</b>"]
                if proj.get('technologies'):
                    project_parts.append(f"| {proj['technologies']}")
                if proj.get('link'):
                    project_parts.append(f'| <a href="{proj["link"]}">Link</a>')

                story.append(Paragraph(' '.join(project_parts), bold_style))

            # Description bullet points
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
    count = data.get('count', 5)  # Default to 1 question
    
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

# GD ROUND

# Add these endpoints to your existing app.py file

@app.route('/generate_gd_topic', methods=['GET'])
def generate_gd_topic():
    prompt = """
Generate exactly 1 group discussion topic that is frequently asked in MNC interviews.
The difficulty should be easy to medium level.

Topic types:
1. Versus topics (A vs B format) - e.g., "Remote Work vs Office Work"
2. Statement topics (for/against format) - e.g., "Social Media Does More Harm Than Good"

Output ONLY a valid JSON object with this exact structure:
{
  "topic": "the discussion topic text",
  "type": "versus" or "statement",
  "options": ["Option A", "Option B"] (only for versus type, empty array for statement)
}

Examples:
- Versus: {"topic": "Android vs iOS: Which is Better for Users?", "type": "versus", "options": ["Android", "iOS"]}
- Statement: {"topic": "Artificial Intelligence Will Replace Most Jobs in the Next Decade", "type": "statement", "options": []}

Generate a current, relevant topic suitable for freshers and entry-level candidates.
"""
    
    result = call_ai(prompt)
    
    # Clean markdown if present
    result = result.replace('```json', '').replace('```', '').strip()
    
    return jsonify({'topic_data': result})


@app.route('/generate_agent_response', methods=['POST'])
def generate_agent_response():
    data = request.json
    topic = data.get('topic', '')
    topic_type = data.get('topic_type', '')
    agent_stance = data.get('agent_stance', '')
    conversation_history = data.get('conversation_history', [])
    agent_personality = data.get('agent_personality', 'balanced')
    
    # Build conversation context
    history_text = "\n".join([
        f"- {entry['speaker']}: {entry['text']}" 
        for entry in conversation_history[-6:]  # Last 6 exchanges
    ])
    
    prompt = f"""
You are participating in a group discussion on the topic: "{topic}"

Your stance: {agent_stance}
Your personality: {agent_personality}

Recent conversation:
{history_text if history_text else "Discussion just started"}

Guidelines for your response:
1. Keep your response between 2-4 sentences (30-60 words)
2. Be conversational and natural, like a real participant
3. Make ONE clear point that supports your stance
4. You can:
   - Present a new argument
   - Build on previous points
   - Counter opposing views (politely)
   - Provide an example or statistic
   - Ask a rhetorical question
5. Use casual interview language (avoid being too formal or academic)
6. Don't repeat points already made
7. Be confident but respectful

Personality traits:
- "aggressive": Be assertive, challenge opposing views, use strong language
- "balanced": Be moderate, acknowledge both sides, focus on logic
- "supportive": Agree with similar views, build on others' points

Generate ONLY your speaking response text (no labels, no JSON, just the text).
"""
    
    response = call_ai(prompt)
    
    # Clean up response
    response = response.strip()
    # Remove any quotes if AI added them
    if response.startswith('"') and response.endswith('"'):
        response = response[1:-1]
    
    return jsonify({'response': response})


@app.route('/text_to_speech', methods=['POST'])
def text_to_speech():
    """Convert text to speech audio using browser's built-in TTS"""
    # This endpoint is not needed - we'll use browser's built-in speechSynthesis API
    return jsonify({'message': 'Use browser speechSynthesis API'})


@app.route('/evaluate_gd_performance', methods=['POST'])
def evaluate_gd_performance():
    data = request.json
    topic = data.get('topic', '')
    user_contributions = data.get('user_contributions', [])
    full_transcript = data.get('full_transcript', [])
    user_stance = data.get('user_stance', '')
    
    # Build user's speaking points
    user_text = "\n".join([f"- {contrib}" for contrib in user_contributions])
    
    # Calculate participation count
    participation_count = len(user_contributions)
    
    prompt = f"""
You are an expert HR interviewer evaluating a candidate's performance in a group discussion.

Topic: "{topic}"
Candidate's stance: {user_stance}
Number of times candidate spoke: {participation_count}

Candidate's contributions:
{user_text}


EVALUATION PHILOSOPHY (VERY STRICT):
1. This is a realistic mock interview, not a confidence booster.
2. Scores must REFLECT ACTUAL PERFORMANCE, even if the result is low.
3. Do NOT be generous. If the candidate spoke little or gave weak points, the score MUST be low.

SCORING RUBRIC (MANDATORY):
- 85–100: Outstanding
  - Spoke many times with structured, clear, and relevant points.
  - Showed strong reasoning, examples, and good communication.
- 70–84: Good
  - Participated actively with mostly relevant and clear points.
  - Some structure and examples, but clear scope for improvement.
- 50–69: Average
  - Spoke a few times but points were basic, vague, repetitive, or only partly relevant.
  - Limited depth or poor structure.
- 30–49: Weak
  - Spoke very little (1–2 short interventions) OR points were mostly unclear or off-topic.


PARTICIPATION CONSTRAINTS (VERY IMPORTANT):
- If the candidate spoke 1–2 times with short/weak points: overall_score MUST be between 10 and 40.
- If the candidate spoke 3–4 times with mixed quality: overall_score MUST be between 30 and 70.
- Only allow scores above 70 if the candidate has:
  - At least 4 meaningful contributions, AND
  - At least some structure, examples, or comparative points in their answers.

Your job:
- Judge ONLY based on the text of their contributions above.
- If their content is generic, very short, or unclear, punish the score accordingly.
- Do NOT assume they did well just because they participated.

OUTPUT FORMAT (STRICT JSON):

{{
  "overall_score": integer between 0 and 100,
  "performance_label": "Excellent" | "Good" | "Average" | "Needs Improvement",
  "strengths": [
    "specific strength 1 (what they did well, even if small)",
    "specific strength 2",
    "specific strength 3"
  ],
  "areas_to_improve": [
    "specific, actionable improvement 1",
    "specific, actionable improvement 2",
    "specific, actionable improvement 3"
  ],
  "detailed_analysis": {{
    "content_quality": "2–3 sentences analyzing their arguments. Be honest and strict. Explain clearly why the content was strong or weak.",
    "communication_skills": "2–3 sentences on clarity, structure, tone, and confidence. Mention hesitations, repetitions, or lack of flow if present.",
    "participation": "2–3 sentences on how often they spoke, timing, and initiative. Comment if they were mostly silent or passive."
  }},
  "example_better_answers": [
    "Example 1: A short but strong 2–3 sentence response they could have given on this topic.",
    "Example 2: Another 2–3 sentence answer with better structure or different angle.",
    "Example 3: A 2–3 sentence response showing how to counter an opposing view effectively."
  ],
  "key_tips": [
    "practical tip 1 – very specific and actionable",
    "practical tip 2 – very specific and actionable",
    "practical tip 3 – very specific and actionable",
    "practical tip 4 – very specific and actionable"
  ]
}}

LABEL MAPPING:
- If overall_score ≥ 85: performance_label = "Excellent"
- If 70 ≤ overall_score < 85: performance_label = "Good"
- If 50 ≤ overall_score < 70: performance_label = "Average"
- If overall_score < 50: performance_label = "Needs Improvement"

Return ONLY the JSON object, with no markdown or extra text.
"""

    
    feedback = call_ai(prompt)
    
    # Clean markdown
    feedback = feedback.replace('```json', '').replace('```', '').strip()
    
    return jsonify({'evaluation': feedback})
if __name__ == '__main__':
    app.run(debug=True, port=5000)