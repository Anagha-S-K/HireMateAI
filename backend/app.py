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
    prompt = f"Analyze resume: {data['resume']} against JD: {data['jd']}. Give match percentage and tips to improve."
    result = call_ai(prompt)
    return jsonify({'result': result})

@app.route('/generate_aptitude', methods=['GET'])
def generate_aptitude():
    prompt = """
    Generate exactly 10 MCQ aptitude questions from big MNCs (e.g., Google, Amazon, Flipkart, Microsoft, Facebook, Apple, Cognizant, TCS, Infosys, ). 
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
    prompt = f"Score these aptitude answers: {data['answers']}. Give score out of 5 and feedback."
    score = call_ai(prompt)
    return jsonify({'score': score})

@app.route('/generate_interview_questions', methods=['POST'])
def generate_interview_questions():
    data = request.json
    type_ = data['type']
    role = data.get('role', '')
    if type_ == 'personality':
        prompt = "Generate 1 common personality-based interview questions.Give different questions each time the program runs.No additional text, explanations, or markdown."
    else:
        prompt = f"Generate 1 technical interview questions for {role} role.No additional text, explanations, or markdown."
    questions = call_ai(prompt)  # Always call_ai() and assign the result
    return jsonify({'questions': questions.split('\n')})

    
@app.route('/analyze_interview', methods=['POST'])
def analyze_interview():
    data = request.json
    prompt = f"Analyze this spoken answer: {data['answer']}. Give feedback on confidence, filler words, and improvements.No additional text, explanations, or markdown"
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