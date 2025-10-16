from flask import Flask, request, jsonify
from flask_cors import CORS
import requests
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
import io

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

@app.route('/enhance_resume', methods=['POST'])
def enhance_resume():
    data = request.json
    prompt = f"Enhance these resume bullet points professionally: {data['bullets']}"
    enhanced = call_ai(prompt)
    return jsonify({'enhanced': enhanced})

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


@app.route('/generate_resume_pdf', methods=['POST'])
def generate_resume_pdf():
    data = request.json
    buffer = io.BytesIO()
    c = canvas.Canvas(buffer, pagesize=A4)
    # Draw resume exactly like your sample (assuming you described it; customize below)
    y = 750  # Start from top
    c.drawString(100, y, f"{data['name']} - {data['email']} - {data['phone']}")
    y -= 20
    c.drawString(100, y, f"LinkedIn: {data['linkedin']} | GitHub: {data['github']} | Location: {data['location']}")
    # Add sections like Education, Experience, etc. (expand this based on your sample)
    # For dates/locations: Format as "Month Year - Month Year, Location"
    for section in ['education', 'experience', 'projects', 'skills', 'leadership']:
        y -= 40
        c.drawString(100, y, section.capitalize())
        for item in data.get(section, []):
            y -= 20
            c.drawString(120, y, item)
    c.save()
    buffer.seek(0)
    return buffer.getvalue(), 200, {'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename=resume.pdf'}

if __name__ == '__main__':
    app.run(debug=True, port=5000)