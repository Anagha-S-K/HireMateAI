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
MODEL = "deepseek/deepseek-chat-v3.1:free"  # Back to original model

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
    Generate exactly 10 MCQ aptitude questions that include fields like Quantitative Aptitude, Logical Reasoning, Verbal Reasoning, Spatial Aptitude, Non Verbal Reasoning from big MNCs (e.g., Google, Amazon, Flipkart, Microsoft, Facebook, Apple, Cognizant, TCS, Infosys, ) only no other topics 
    Output ONLY a valid JSON array of objects, nothing else. 
    Each object must have: "question" (string), "options" (array of 4 strings), "answer" (string, e.g., "A").
    Example format: [{"question": "Example?", "options": ["A", "B", "C", "D"], "answer": "A"}]
    No additional text, explanations, or markdown.
    """
    questions = call_ai(prompt)
    # Log for debugging
    print("Raw AI response:", questions)
    return jsonify({'questions': questions})


@app.route('/check_aptitude', methods=['POST'])
def check_aptitude():
    data = request.json
    # AI evaluates answers; in reality, you'd compare to correct answers
    prompt = f"Score these aptitude answers: {data['answers']}. Give score out of 10 and feedback on how to improve. Each correct answer carries 1 mark and each wrong answer carries 0 marks. No additional text, explanations, or markdown."
    score = call_ai(prompt)
    return jsonify({'score': score})

@app.route('/generate_interview_questions', methods=['POST'])
def generate_interview_questions():
    data = request.json
    type_ = data['type']
    role = data.get('role', '')
    if type_ == 'personality':
        prompt = f"""
        Generate exactly 1 diverse personality-based interview questions for freshers which not much experience. Give different question each time.
        Focus on behavioral, situational, and cultural fit questions relevant to MNCs like Google, Amazon, or TCS.
        Ensure questions are realistic, varied in difficulty, and different each time. Base them on common MNC interview patterns.
        Output ONLY a valid JSON array of strings (the questions), nothing else. No additional text, explanations, or markdown.
        Example: "Question 1", "Question 2", ..., "Question 5"
        """
    else:
        prompt = f"""
        Generate exactly 1 technical interview questions for the {role} role, tailored for engineering students with backgrounds in AI/ML, software development, and projects like API integrations or web apps.
        Include a mix of coding, algorithms, system design, and problem-solving relevant to MNCs like Google, Amazon, or TCS.
        Ensure questions are accurate, varied in difficulty (easy to medium), and different each time. Base them on real interview patterns (e.g., leetcode-style for coding).
        Output ONLY a valid JSON array of strings (the questions), nothing else. No additional text, explanations, or markdown.
        Example: ["Question 1", "Question 2", ..., "Question 5"]"""
    questions = call_ai(prompt)  # Always call_ai() and assign the result
    return jsonify({'questions': questions.split('\n')})

    
@app.route('/analyze_interview', methods=['POST'])
def analyze_interview():
    data = request.json
    prompt = f"""You are an expert interview coach for engineering students preparing for tech roles.
    Analyze this spoken answer {data['answer']} to the interview question.
    Step 1: Understand the content - assess accuracy, relevance to the question, and depth (e.g., for technical: correctness of concepts; for personality: specific examples).
    Step 2: Evaluate delivery - score confidence (1-10), note filler words (e.g., 'um', 'like'), pacing, and clarity.
    Step 3: Provide 3-5 specific suggestions on speaking confidently (e.g., use power poses, practice pauses, structure with STAR method for behavioral answers).
    Step 4: Give 2-3 example strong answers for this exact question, tailored for an engineering student (e.g., referencing AI projects or coding experience).
    Output ONLY this JSON structure, nothing else:
    {{
      "content_analysis": "Detailed paragraph on content strengths/weaknesses",
      "delivery_score": {{"confidence": integer (1-10), "filler_words": "List or count", "clarity": "Brief assessment"}},
      "confidence_suggestions": ["Suggestion 1", "Suggestion 2", ...],
      "example_answers": ["Example 1", "Example 2", ...]
    }}
    No additional text, explanations, or markdown.
    """
    feedback = call_ai(prompt)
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