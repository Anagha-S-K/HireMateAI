import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './CreateResume.css';

const CreateResume = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState('template-selection');
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [selectedText, setSelectedText] = useState('');
  const [enhancedText, setEnhancedText] = useState('');
  const [zoomLevel, setZoomLevel] = useState(0.65); // Default 65% zoom
  
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    location: '',
    linkedin: '',
    github: '',
    portfolio: '',
    
    education: [{
      institution: '',
      degree: '',
      field: '',
      gpa: '',
      startDate: '',
      endDate: '',
      location: ''
    }],
    
    experience: [{
      company: '',
      position: '',
      startDate: '',
      endDate: '',
      location: '',
      responsibilities: ['']
    }],
    
    skills: {
      technical: '',
      frameworks: '',
      tools: ''
    },
    
    projects: [{
      name: '',
      technologies: '',
      link: '',
      description: ['']
    }],
    
    certifications: [{
      name: '',
      issuer: '',
      date: '',
      credentialId: ''
    }],
    
    leadership: ['']
  });

  const templates = [
    {
      id: 'classic',
      name: 'Classic',
      description: 'Traditional single-column layout, perfect for most industries'
    },
    {
      id: 'modern',
      name: 'Modern',
      description: 'Clean and professional design with optimized spacing'
    }
  ];

  const handleInputChange = (section, index, field, value) => {
    const newData = { ...formData };
    
    if (section === 'skills') {
      newData.skills[field] = value;
    } else if (Array.isArray(newData[section])) {
      newData[section][index][field] = value;
    } else {
      newData[field] = value;
    }
    
    setFormData(newData);
  };

  const handleArrayFieldChange = (section, itemIndex, field, valueIndex, value) => {
    const newData = { ...formData };
    if (Array.isArray(newData[section][itemIndex][field])) {
      newData[section][itemIndex][field][valueIndex] = value;
    } else {
      newData[section][valueIndex] = value;
    }
    setFormData(newData);
  };

  const addItem = (section, template) => {
    const newData = { ...formData };
    newData[section].push(template);
    setFormData(newData);
  };

  const removeItem = (section, index) => {
    const newData = { ...formData };
    newData[section].splice(index, 1);
    setFormData(newData);
  };

  const addArrayField = (section, itemIndex, field) => {
    const newData = { ...formData };
    if (field) {
      newData[section][itemIndex][field].push('');
    } else {
      newData[section].push('');
    }
    setFormData(newData);
  };

  const removeArrayField = (section, itemIndex, field, valueIndex) => {
    const newData = { ...formData };
    if (field) {
      newData[section][itemIndex][field].splice(valueIndex, 1);
    } else {
      newData[section].splice(itemIndex, 1);
    }
    setFormData(newData);
  };

  const handleEnhanceWithAI = async () => {
    if (!selectedText.trim()) {
      alert('Please select text to enhance');
      return;
    }

    setIsEnhancing(true);
    try {
      const response = await fetch('/enhance_resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bullets: selectedText })
      });
      
      if (!response.ok) {
        throw new Error('Failed to enhance text');
      }
      
      const data = await response.json();
      setEnhancedText(data.enhanced);
    } catch (error) {
      console.error('Enhancement error:', error);
      alert('Failed to enhance text. Please check your AI API configuration.');
    } finally {
      setIsEnhancing(false);
    }
  };

  const handleDownloadResume = async () => {
    try {
      const response = await fetch('/generate_resume_pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, template: selectedTemplate })
      });
      
      if (!response.ok) {
        throw new Error('Failed to generate PDF');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${formData.firstName || 'Resume'}_${formData.lastName || ''}_Resume.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Resume generation error:', error);
      alert('Failed to generate resume. Please try again.');
    }
  };

  const handleTextSelection = () => {
    const selection = window.getSelection().toString().trim();
    if (selection && selection.length > 3) {
      setSelectedText(selection);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const [year, month] = dateStr.split('-');
    const date = new Date(year, month - 1);
    const monthName = date.toLocaleDateString('en-US', { month: 'short' });
    return `${monthName} ${year}`;
  };

  // Zoom handlers
  const handleZoomIn = () => {
    setZoomLevel(prev => Math.min(prev + 0.1, 1.2));
  };

  const handleZoomOut = () => {
    setZoomLevel(prev => Math.max(prev - 0.1, 0.4));
  };

  const handleFitToScreen = () => {
    setZoomLevel(0.65);
  };

  // Template Selection Screen
  if (currentStep === 'template-selection') {
    return (
      <div className="resume-bg">
        <button className="resume-back-btn" onClick={() => navigate('/select-option')}>
          Back
        </button>

        <div className="template-selection-container">
          <h1 className="template-selection-title">SELECT A TEMPLATE</h1>
          <p className="template-selection-subtitle">Choose a template and start creating resume with us.</p>
          
          <div className="template-cards-grid">
            {templates.map(template => (
              <div 
                key={template.id}
                className={`template-selection-card ${selectedTemplate === template.id ? 'selected' : ''}`}
                onClick={() => setSelectedTemplate(template.id)}
              >
                <div className="template-preview-large">
                  {template.id === 'classic' ? (
                    <div className="classic-preview">
                      <div className="preview-header">FIRST LAST</div>
                       <div className="preview-contact">
  {formData.phone && `${formData.phone} • `}
  {formData.email && (
    <a href={`mailto:${formData.email}`} target="_blank" rel="noopener noreferrer">
      {formData.email}
    </a>
  )}
  {formData.linkedin && (
    <>
      {" • "}
      <a href={formData.linkedin} target="_blank" rel="noopener noreferrer">
        LinkedIn
      </a>
    </>
  )}
  {formData.github && (
    <>
      {" • "}
      <a href={formData.github} target="_blank" rel="noopener noreferrer">
        GitHub
      </a>
    </>
  )}
</div>

                      <div className="preview-section-title">Education</div>
                      <div className="preview-divider"></div>

                      <div className="preview-content">
                        <div className="preview-bold">University Name</div>
                        <div>Bachelor of Engineering in Computer Science | CGPA: 8.5/10</div>
                      </div>
                      <div className="preview-section-title">Experience</div>
                      <div className="preview-content">
                        <div className="preview-bold">Company Name</div>
                        <div>Software Engineer • Apr 2025 – Present</div>
                        <div>• Achieved measurable impact through innovative solutions</div>
                      </div>
                    </div>
                  ) : (
                    <div className="modern-preview">
                      <div className="preview-header-modern">FIRST LAST</div>
                      <div className="preview-contact-modern">+91 1234567890 • firstlast@gmail.com</div>
                      <div className="preview-contact-modern">LinkedIn • GitHub</div>
                      <div className="preview-section-title-modern">Education</div>
                      <div className="preview-content-modern">
                        <div className="preview-row">
                          <div className="preview-bold">University Name</div>
                          <div className="preview-date">2022 – 2026(Expected)</div>
                        </div>
                        <div className="preview-text">Bachelor of Engineering in Computer Science</div>
                        <div className="preview-text">CGPA: 8.5/10</div>
                      </div>
                      <div className="preview-section-title-modern">Experience</div>
                      <div className="preview-content-modern">
                        <div className="preview-row">
                          <div className="preview-bold">Company Name</div>
                          <div className="preview-date">Apr 2025 – May 2025</div>
                        </div>
                        <div className="preview-text">Software Engineer</div>
                        <div className="preview-text">• Delivered high-impact solutions...</div>
                      </div>
                    </div>
                  )}
                </div>
                
                <div className="template-selection-info">
                  <input 
                    type="radio" 
                    name="template" 
                    checked={selectedTemplate === template.id}
                    onChange={() => setSelectedTemplate(template.id)}
                    className="template-radio"
                  />
                  <div>
                    <h3 className="template-card-title">{template.name}</h3>
                    <p className="template-card-description">{template.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="template-selection-actions">
            <button 
              className="cancel-template-btn" 
              onClick={() => navigate('/select-option')}
            >
              Cancel
            </button>
            <button 
              className="confirm-template-btn" 
              onClick={() => setCurrentStep('editing')}
              disabled={!selectedTemplate}
            >
              Confirm
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Main Editing Screen with Split View
return (
  <div className="resume-bg-split" onMouseUp={handleTextSelection}>
    <div className="split-container">
      {/* LEFT SIDE - Form */}
      <div className="form-side">
        <div className="form-header-fixed">
          <div className="form-actions">
            <button
              className="change-template-btn"
              onClick={() => setCurrentStep('template-selection')}
            >
              Change Template
            </button>
            <button className="download-btn" onClick={handleDownloadResume}>
              Download ↓
            </button>
          </div>
        </div>

        <div className="form-tabs">
          <button className="tab-btn active">Resume Details</button>
        </div>

        {/* AI Enhancement Section - Only shows when text is selected */}
        {selectedText && (
          <div className="enhance-section-fixed">
            <div className="enhance-box-compact">
              <div className="enhance-header">
                <h4>✨ Enhance with AI</h4>
                <button
                  className="close-enhance-btn"
                  onClick={() => {
                    setSelectedText('');
                    setEnhancedText('');
                  }}
                >
                  ×
                </button>
              </div>
              <p className="selected-text-compact">
                "{selectedText.substring(0, 60)}..."
              </p>
              <div className="enhance-actions">
                <button
                  className="enhance-btn-compact"
                  onClick={handleEnhanceWithAI}
                  disabled={isEnhancing}
                >
                  {isEnhancing ? 'Enhancing...' : 'Enhance'}
                </button>
              </div>
              {enhancedText && (
                <div className="enhanced-result-compact">
                  <p>{enhancedText}</p>
                  <button
                    className="copy-enhanced-btn"
                    onClick={() => {
                      navigator.clipboard.writeText(enhancedText);
                      alert('Copied to clipboard!');
                      setEnhancedText('');
                      setSelectedText('');
                    }}
                  >
                    Copy
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="form-content-scrollable">
          {/* Personal Info */}
          <div className="form-section-collapsible">
            <div className="section-header-collapsible">
              <span className="section-icon">👤</span>
              <h2>Personal Info</h2>
            </div>
            <div className="section-content">
              <div className="input-row">
                <div className="input-group">
                  <label>First Name</label>
                  <input
                    type="text"
                    value={formData.firstName}
                    onChange={(e) =>
                      setFormData({ ...formData, firstName: e.target.value })
                    }
                    placeholder="First Name"
                  />
                </div>
                <div className="input-group">
                  <label>Last Name</label>
                  <input
                    type="text"
                    value={formData.lastName}
                    onChange={(e) =>
                      setFormData({ ...formData, lastName: e.target.value })
                    }
                    placeholder="Last Name"
                  />
                </div>
              </div>
              <div className="input-row">
                <div className="input-group">
                  <label>Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    placeholder="firstlast@gmail.com"
                  />
                </div>
                <div className="input-group">
                  <label>Phone</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    placeholder="+91 1234567890"
                  />
                </div>
              </div>
              <div className="input-group full-width">
                <label>Location</label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) =>
                    setFormData({ ...formData, location: e.target.value })
                  }
                  placeholder="City, State"
                />
              </div>
              <div className="input-row">
                <div className="input-group">
                  <label>LinkedIn</label>
                  <input
                    type="url"
                    value={formData.linkedin}
                    onChange={(e) =>
                      setFormData({ ...formData, linkedin: e.target.value })
                    }
                    placeholder="LinkedIn"
                  />
                </div>
                <div className="input-group">
                  <label>GitHub</label>
                  <input
                    type="url"
                    value={formData.github}
                    onChange={(e) =>
                      setFormData({ ...formData, github: e.target.value })
                    }
                    placeholder="GitHub"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Education */}
          <div className="form-section-collapsible">
            <div className="section-header-collapsible">
              <span className="section-icon">🎓</span>
              <h2>Education</h2>
              <button
                className="add-section-btn"
                onClick={() =>
                  addItem('education', {
                    institution: '',
                    degree: '',
                    field: '',
                    gpa: '',
                    startDate: '',
                    endDate: '',
                    location: '',
                  })
                }
                type="button"
              >
                + Add
              </button>
            </div>
            <div className="section-content">
              {formData.education.map((edu, idx) => (
                <div key={idx} className="subsection-item">
                  {formData.education.length > 1 && (
                    <button
                      className="remove-subsection-btn"
                      onClick={() => removeItem('education', idx)}
                      type="button"
                    >
                      🗑️
                    </button>
                  )}
                  <div className="input-group full-width">
                    <label>Institution</label>
                    <input
                      type="text"
                      value={edu.institution}
                      onChange={(e) =>
                        handleInputChange(
                          'education',
                          idx,
                          'institution',
                          e.target.value
                        )
                      }
                      placeholder="University Name"
                    />
                  </div>
                  <div className="input-row">
                    <div className="input-group">
                      <label>Degree</label>
                      <input
                        type="text"
                        value={edu.degree}
                        onChange={(e) =>
                          handleInputChange(
                            'education',
                            idx,
                            'degree',
                            e.target.value
                          )
                        }
                        placeholder="Bachelor of Engineering"
                      />
                    </div>
                    <div className="input-group">
                      <label>Field of Study</label>
                      <input
                        type="text"
                        value={edu.field}
                        onChange={(e) =>
                          handleInputChange(
                            'education',
                            idx,
                            'field',
                            e.target.value
                          )
                        }
                        placeholder="Computer Science"
                      />
                    </div>
                  </div>
                  <div className="input-row">
                    <div className="input-group">
                      <label>Location</label>
                      <input
                        type="text"
                        value={edu.location}
                        onChange={(e) =>
                          handleInputChange(
                            'education',
                            idx,
                            'location',
                            e.target.value
                          )
                        }
                        placeholder="City"
                      />
                    </div>
                    <div className="input-group">
                      <label>CGPA/GPA (optional)</label>
                      <input
                        type="text"
                        value={edu.gpa}
                        onChange={(e) =>
                          handleInputChange(
                            'education',
                            idx,
                            'gpa',
                            e.target.value
                          )
                        }
                        placeholder="8.5/10"
                      />
                    </div>
                  </div>
                  <div className="input-row">
                    <div className="input-group">
                      <label>Start Date</label>
                      <input
                        type="month"
                        value={edu.startDate}
                        onChange={(e) =>
                          handleInputChange(
                            'education',
                            idx,
                            'startDate',
                            e.target.value
                          )
                        }
                      />
                    </div>
                    <div className="input-group">
                      <label>End Date</label>
                      <input
                        type="month"
                        value={edu.endDate}
                        onChange={(e) =>
                          handleInputChange(
                            'education',
                            idx,
                            'endDate',
                            e.target.value
                          )
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Experience */}
          <div className="form-section-collapsible">
            <div className="section-header-collapsible">
              <span className="section-icon">💼</span>
              <h2>Experience</h2>
              <button
                className="add-section-btn"
                onClick={() =>
                  addItem('experience', {
                    company: '',
                    position: '',
                    startDate: '',
                    endDate: '',
                    location: '',
                    responsibilities: [''],
                  })
                }
                type="button"
              >
                + Add
              </button>
            </div>
            <div className="section-content">
              {formData.experience.map((exp, idx) => (
                <div key={idx} className="subsection-item">
                  {formData.experience.length > 1 && (
                    <button
                      className="remove-subsection-btn"
                      onClick={() => removeItem('experience', idx)}
                      type="button"
                    >
                      🗑️
                    </button>
                  )}
                  <div className="input-group full-width">
                    <label>Company</label>
                    <input
                      type="text"
                      value={exp.company}
                      onChange={(e) =>
                        handleInputChange(
                          'experience',
                          idx,
                          'company',
                          e.target.value
                        )
                      }
                      placeholder="Company Name"
                    />
                  </div>
                  <div className="input-row">
                    <div className="input-group">
                      <label>Position</label>
                      <input
                        type="text"
                        value={exp.position}
                        onChange={(e) =>
                          handleInputChange(
                            'experience',
                            idx,
                            'position',
                            e.target.value
                          )
                        }
                        placeholder="Software Engineer"
                      />
                    </div>
                    <div className="input-group">
                      <label>Location</label>
                      <input
                        type="text"
                        value={exp.location}
                        onChange={(e) =>
                          handleInputChange(
                            'experience',
                            idx,
                            'location',
                            e.target.value
                          )
                        }
                        placeholder="City"
                      />
                    </div>
                  </div>
                  <div className="input-row">
                    <div className="input-group">
                      <label>Start Date</label>
                      <input
                        type="month"
                        value={exp.startDate}
                        onChange={(e) =>
                          handleInputChange(
                            'experience',
                            idx,
                            'startDate',
                            e.target.value
                          )
                        }
                      />
                    </div>
                    <div className="input-group">
                      <label>End Date (Leave empty for Present)</label>
                      <input
                        type="month"
                        value={exp.endDate}
                        onChange={(e) =>
                          handleInputChange(
                            'experience',
                            idx,
                            'endDate',
                            e.target.value
                          )
                        }
                      />
                    </div>
                  </div>
                  <div className="responsibilities-list">
                    <label>Responsibilities</label>
                    {exp.responsibilities.map((resp, respIdx) => (
                      <div key={respIdx} className="bullet-item">
                        <textarea
                          value={resp}
                          onChange={(e) =>
                            handleArrayFieldChange(
                              'experience',
                              idx,
                              'responsibilities',
                              respIdx,
                              e.target.value
                            )
                          }
                          placeholder="• Describe your achievement with quantified impact..."
                          rows="2"
                        />
                        {exp.responsibilities.length > 1 && (
                          <button
                            className="remove-bullet-icon"
                            onClick={() =>
                              removeArrayField(
                                'experience',
                                idx,
                                'responsibilities',
                                respIdx
                              )
                            }
                            type="button"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      className="add-bullet-link"
                      onClick={() =>
                        addArrayField('experience', idx, 'responsibilities')
                      }
                      type="button"
                    >
                      + Add Bullet Point
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Projects */}
          <div className="form-section-collapsible">
            <div className="section-header-collapsible">
              <span className="section-icon">🚀</span>
              <h2>Projects</h2>
              <button
                className="add-section-btn"
                onClick={() =>
                  addItem('projects', {
                    name: '',
                    technologies: '',
                    link: '',
                    description: [''],
                  })
                }
                type="button"
              >
                + Add
              </button>
            </div>
            <div className="section-content">
              {formData.projects.map((proj, idx) => (
                <div key={idx} className="subsection-item">
                  {formData.projects.length > 1 && (
                    <button
                      className="remove-subsection-btn"
                      onClick={() => removeItem('projects', idx)}
                      type="button"
                    >
                      🗑️
                    </button>
                  )}
                  <div className="input-row">
                    <div className="input-group">
                      <label>Project Name</label>
                      <input
                        type="text"
                        value={proj.name}
                        onChange={(e) =>
                          handleInputChange(
                            'projects',
                            idx,
                            'name',
                            e.target.value
                          )
                        }
                        placeholder="Project Title"
                      />
                    </div>
                    <div className="input-group">
                      <label>Link (optional)</label>
                      <input
                        type="text"
                        value={proj.link}
                        onChange={(e) =>
                          handleInputChange(
                            'projects',
                            idx,
                            'link',
                            e.target.value
                          )
                        }
                        placeholder="GitHub / Demo Link"
                      />
                    </div>
                  </div>
                  <div className="input-group full-width">
                    <label>Technologies Used</label>
                    <input
                      type="text"
                      value={proj.technologies}
                      onChange={(e) =>
                        handleInputChange(
                          'projects',
                          idx,
                          'technologies',
                          e.target.value
                        )
                      }
                      placeholder="Python, JavaScript, React"
                    />
                  </div>
                  <div className="responsibilities-list">
                    <label>Description</label>
                    {proj.description.map((desc, descIdx) => (
                      <div key={descIdx} className="bullet-item">
                        <textarea
                          value={desc}
                          onChange={(e) =>
                            handleArrayFieldChange(
                              'projects',
                              idx,
                              'description',
                              descIdx,
                              e.target.value
                            )
                          }
                          placeholder="• Project achievement or key feature..."
                          rows="2"
                        />
                        {proj.description.length > 1 && (
                          <button
                            className="remove-bullet-icon"
                            onClick={() =>
                              removeArrayField(
                                'projects',
                                idx,
                                'description',
                                descIdx
                              )
                            }
                            type="button"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      className="add-bullet-link"
                      onClick={() =>
                        addArrayField('projects', idx, 'description')
                      }
                      type="button"
                    >
                      + Add Description
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Skills */}
          <div className="form-section-collapsible">
            <div className="section-header-collapsible">
              <span className="section-icon">⚡</span>
              <h2>Technical Skills</h2>
            </div>
            <div className="section-content">
              <div className="input-group full-width">
                <label>Languages</label>
                <input
                  type="text"
                  value={formData.skills.technical}
                  onChange={(e) =>
                    handleInputChange(
                      'skills',
                      null,
                      'technical',
                      e.target.value
                    )
                  }
                  placeholder="Python, JavaScript, Java, SQL"
                />
              </div>
              <div className="input-group full-width">
                <label>Frameworks</label>
                <input
                  type="text"
                  value={formData.skills.frameworks}
                  onChange={(e) =>
                    handleInputChange(
                      'skills',
                      null,
                      'frameworks',
                      e.target.value
                    )
                  }
                  placeholder="React, Flask, Node.js, TensorFlow"
                />
              </div>
              <div className="input-group full-width">
                <label>Tools</label>
                <input
                  type="text"
                  value={formData.skills.tools}
                  onChange={(e) =>
                    handleInputChange('skills', null, 'tools', e.target.value)
                  }
                  placeholder="VS Code, GitHub, Docker, AWS"
                />
              </div>
            </div>
          </div>

          {/* Certifications */}
          <div className="form-section-collapsible">
            <div className="section-header-collapsible">
              <span className="section-icon">🏆</span>
              <h2>Certifications</h2>
              <button
                className="add-section-btn"
                onClick={() =>
                  addItem('certifications', {
                    name: '',
                    issuer: '',
                    date: '',
                    credentialId: '',
                  })
                }
                type="button"
              >
                + Add
              </button>
            </div>
            <div className="section-content">
              {formData.certifications.map((cert, idx) => (
                <div key={idx} className="subsection-item">
                  {formData.certifications.length > 1 && (
                    <button
                      className="remove-subsection-btn"
                      onClick={() => removeItem('certifications', idx)}
                      type="button"
                    >
                      🗑️
                    </button>
                  )}
                  <div className="input-group full-width">
                    <label>Certification Name</label>
                    <input
                      type="text"
                      value={cert.name}
                      onChange={(e) =>
                        handleInputChange(
                          'certifications',
                          idx,
                          'name',
                          e.target.value
                        )
                      }
                      placeholder="AWS Certified Developer"
                    />
                  </div>
                  <div className="input-row">
                    <div className="input-group">
                      <label>Issuing Organization</label>
                      <input
                        type="text"
                        value={cert.issuer}
                        onChange={(e) =>
                          handleInputChange(
                            'certifications',
                            idx,
                            'issuer',
                            e.target.value
                          )
                        }
                        placeholder="Amazon Web Services"
                      />
                    </div>
                    <div className="input-group">
                      <label>Date</label>
                      <input
                        type="month"
                        value={cert.date}
                        onChange={(e) =>
                          handleInputChange(
                            'certifications',
                            idx,
                            'date',
                            e.target.value
                          )
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Leadership / Extracurricular - FORM ONLY (preview is in templates) */}
          <div className="form-section-collapsible">
            <div className="section-header-collapsible">
              <span className="section-icon">⭐</span>
              <h2>Leadership / Extracurricular</h2>
            </div>
            <div className="section-content">
              <div className="form-group">
                <label>Leadership / Extracurricular</label>
                <div className="bullet-section">
                  {formData.leadership.map((item, idx) => (
                    <div key={idx} className="bullet-input-wrapper">
                      <input
                        type="text"
                        value={item}
                        onChange={(e) =>
                          handleArrayChange(
                            'leadership',
                            idx,
                            e.target.value
                          )
                        }
                        className="bullet-input"
                        placeholder="Club Name • Role • Institution"
                      />
                      {formData.leadership.length > 1 && (
                        <button
                          className="remove-bullet-icon"
                          onClick={() => removeArrayField('leadership', idx)}
                          type="button"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  ))}

                  <button
                    className="add-bullet-link"
                    onClick={() => addArrayField('leadership')}
                    type="button"
                  >
                    + Add Item
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>{/* end .form-content-scrollable */}
      </div>{/* end .form-side */}

      {/* RIGHT SIDE - Live Preview with Zoom Controls */}
      <div className="preview-side">
        <div className="preview-controls">
          <button
            className="zoom-btn"
            onClick={handleZoomOut}
            disabled={zoomLevel <= 0.4}
            title="Zoom Out"
            type="button"
          >
            −
          </button>

          <span className="zoom-level">{Math.round(zoomLevel * 100)}%</span>

          <button
            className="zoom-btn"
            onClick={handleZoomIn}
            disabled={zoomLevel >= 1.2}
            title="Zoom In"
            type="button"
          >
            +
          </button>

          <button
            className="fit-btn"
            onClick={handleFitToScreen}
            title="Fit to Screen"
            type="button"
          >
            Fit
          </button>
        </div>

        <div className="preview-scroll-container">
          <div
            className="preview-container"
            style={{ transform: `scale(${zoomLevel})` }}
          >
            <div className="preview-page">
              {selectedTemplate === 'classic' ? (
                <ClassicResumePreview
                  data={formData}
                  formatDate={formatDate}
                />
              ) : (
                <ModernResumePreview
                  data={formData}
                  formatDate={formatDate}
                />
              )}
            </div>
          </div>
        </div>
      </div>{/* end .preview-side */}
    </div>{/* end .split-container */}
  </div>
); // end return
}; // end CreateResume component

// Classic Resume Preview Component
const ClassicResumePreview = ({ data, formatDate }) => {
  const displayName =
    data.firstName || data.lastName
      ? `${data.firstName || 'FIRST'} ${data.lastName || 'LAST'}`.toUpperCase()
      : 'FIRST LAST';

  return (
    <div className="resume-preview classic-template">
      {/* Header */}
      <div className="resume-header-classic">
        <h1 className="resume-name-classic">{displayName}</h1>

        <div className="resume-contact-classic">
          {data.phone && (
            <a
              href={`tel:${data.phone}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {data.phone}
            </a>
          )}

          {data.email && (
            <>
              {' '}
              • <a href={`mailto:${data.email}`}>{data.email}</a>
            </>
          )}

          {data.linkedin && (
            <>
              {' '}
              •{' '}
              <a
                href={data.linkedin}
                target="_blank"
                rel="noopener noreferrer"
              >
                LinkedIn
              </a>
            </>
          )}

          {data.github && (
            <>
              {' '}
              •{' '}
              <a
                href={data.github}
                target="_blank"
                rel="noopener noreferrer"
              >
                GitHub
              </a>
            </>
          )}
        </div>
      </div>

      {/* Education */}
      {data.education.some((edu) => edu.institution) && (
        <div className="resume-section-preview">
          <h2 className="section-title-preview">Education</h2>
          {data.education
            .filter((edu) => edu.institution)
            .map((edu, idx) => (
              <div key={idx} className="section-item-preview">
                <div className="item-title-preview">{edu.institution}</div>
                <div className="item-subtitle-preview">
                  {edu.degree}{' '}
                  {edu.field && `in ${edu.field}`}{' '}
                  {edu.gpa && `| CGPA: ${edu.gpa}`}
                </div>
                {edu.location && (
                  <div className="item-location-preview">{edu.location}</div>
                )}
              </div>
            ))}
        </div>
      )}

      {/* Experience */}
      {data.experience.some((exp) => exp.company) && (
        <div className="resume-section-preview">
          <h2 className="section-title-preview">Experience</h2>
          {data.experience
            .filter((exp) => exp.company)
            .map((exp, idx) => (
              <div key={idx} className="section-item-preview">
                <div className="item-title-preview">{exp.company}</div>
                <div className="item-subtitle-preview">
                  {exp.position || 'Position'} • {formatDate(exp.startDate)} –{' '}
                  {exp.endDate ? formatDate(exp.endDate) : 'Present'}
                </div>
                {exp.location && (
                  <div className="item-location-preview">{exp.location}</div>
                )}
                {exp.responsibilities.some((r) => r.trim()) && (
                  <ul className="bullet-list-preview">
                    {exp.responsibilities
                      .filter((r) => r.trim())
                      .map((resp, ridx) => (
                        <li key={ridx}>{resp}</li>
                      ))}
                  </ul>
                )}
              </div>
            ))}
        </div>
      )}

      {/* Projects */}
      {data.projects.some((proj) => proj.name) && (
        <div className="resume-section-preview">
          <h2 className="section-title-preview">Projects</h2>
          {data.projects
            .filter((proj) => proj.name)
            .map((proj, idx) => (
              <div key={idx} className="section-item-preview">
                <div className="item-title-preview">
                  {proj.name}{' '}
                  {proj.technologies && `| ${proj.technologies}`}{' '}
                  {proj.link && `| ${proj.link}`}
                </div>
                {proj.description.some((d) => d.trim()) && (
                  <ul className="bullet-list-preview">
                    {proj.description
                      .filter((d) => d.trim())
                      .map((desc, didx) => (
                        <li key={didx}>{desc}</li>
                      ))}
                  </ul>
                )}
              </div>
            ))}
        </div>
      )}

      {/* Technical Skills */}
      {(data.skills.technical ||
        data.skills.frameworks ||
        data.skills.tools) && (
        <div className="resume-section-preview">
          <h2 className="section-title-preview">Technical Skills</h2>
          {data.skills.technical && (
            <div className="skill-line-preview">
              <span className="skill-category-preview">Languages:</span>{' '}
              {data.skills.technical}
            </div>
          )}
          {data.skills.frameworks && (
            <div className="skill-line-preview">
              <span className="skill-category-preview">Frameworks:</span>{' '}
              {data.skills.frameworks}
            </div>
          )}
          {data.skills.tools && (
            <div className="skill-line-preview">
              <span className="skill-category-preview">Tools:</span>{' '}
              {data.skills.tools}
            </div>
          )}
        </div>
      )}

      {/* Certifications */}
      {data.certifications.some((cert) => cert.name) && (
        <div className="resume-section-preview">
          <h2 className="section-title-preview">Certifications</h2>
          {data.certifications
            .filter((cert) => cert.name)
            .map((cert, idx) => (
              <div key={idx} className="cert-item-preview">
                <span className="cert-name-preview">{cert.name}</span>
                {cert.issuer && ` | ${cert.issuer}`}
                {cert.date && ` | ${formatDate(cert.date)}`}
              </div>
            ))}
        </div>
      )}

      {/* Leadership */}
      {Array.isArray(data.leadership) &&
        data.leadership.filter((item) => item && item.trim()).length > 0 && (
          <div className="resume-section-preview">
            <h2 className="section-title-preview">
              Leadership / Extracurricular
            </h2>

            {data.leadership
              .filter((item) => item && item.trim())
              .map((item, idx) => (
                <div key={idx} className="leadership-item-preview">
                  {item}
                </div>
              ))}
          </div>
        )}
    </div>
  );
};

// Modern Resume Preview (Matching your resume format)
const ModernResumePreview = ({ data, formatDate }) => {
  const displayName =
    data.firstName || data.lastName
      ? `${data.firstName || 'FIRST'} ${data.lastName || 'LAST'}`.toUpperCase()
      : 'FIRST LAST';

  const contactLine1 = [
    data.phone || '+91 1234567890',
    data.email || 'firstlast@gmail.com',
  ].join(' • ');

  const contactLine2 = [
    data.linkedin && 'LinkedIn',
    data.github && 'GitHub',
  ]
    .filter(Boolean)
    .join(' • ');

  return (
    <div className="resume-preview modern-template">
      {/* Header */}
      <div className="resume-header-modern">
        <h1 className="resume-name-modern">{displayName}</h1>
        <div className="resume-contact-modern">{contactLine1}</div>
        {contactLine2 && (
          <div className="resume-contact-modern">{contactLine2}</div>
        )}
      </div>

      {/* Education */}
      {data.education.some((edu) => edu.institution) && (
        <div className="resume-section-preview">
          <h2 className="section-title-preview-modern">Education</h2>
          {data.education
            .filter((edu) => edu.institution)
            .map((edu, idx) => (
              <div key={idx} className="section-item-preview-modern">
                <div className="item-header-flex">
                  <div className="item-title-preview-modern">
                    {edu.institution}
                  </div>
                  {(edu.startDate || edu.endDate) && (
                    <div className="item-date-preview-modern">
                      {formatDate(edu.startDate) || '----'} –{' '}
                      {formatDate(edu.endDate) || '(Expected)'}
                    </div>
                  )}
                </div>
                {edu.degree && edu.field && (
                  <div className="item-subtitle-preview-modern">
                    {edu.degree} in {edu.field}
                  </div>
                )}
                {edu.gpa && (
                  <div className="item-subtitle-preview-modern">
                    CGPA: {edu.gpa}
                  </div>
                )}
              </div>
            ))}
        </div>
      )}

      {/* Experience */}
      {data.experience.some((exp) => exp.company) && (
        <div className="resume-section-preview">
          <h2 className="section-title-preview-modern">Experience</h2>
          {data.experience
            .filter((exp) => exp.company)
            .map((exp, idx) => (
              <div key={idx} className="section-item-preview-modern">
                <div className="item-header-flex">
                  <div className="item-title-preview-modern">
                    {exp.company}
                  </div>
                  {(exp.startDate || exp.endDate) && (
                    <div className="item-date-preview-modern">
                      {formatDate(exp.startDate)} –{' '}
                      {exp.endDate ? formatDate(exp.endDate) : 'Present'}
                    </div>
                  )}
                </div>
                <div className="item-subtitle-preview-modern">
                  {exp.position || 'Position'}
                </div>
                {exp.location && (
                  <div className="item-location-preview-modern">
                    {exp.location}
                  </div>
                )}
                {exp.responsibilities.some((r) => r.trim()) && (
                  <ul className="bullet-list-preview-modern">
                    {exp.responsibilities
                      .filter((r) => r.trim())
                      .map((resp, ridx) => (
                        <li key={ridx}>{resp}</li>
                      ))}
                  </ul>
                )}
              </div>
            ))}
        </div>
      )}

      {/* Projects */}
      {data.projects.some((proj) => proj.name) && (
        <div className="resume-section-preview">
          <h2 className="section-title-preview-modern">Projects</h2>
          {data.projects
            .filter((proj) => proj.name)
            .map((proj, idx) => (
              <div key={idx} className="section-item-preview-modern">
                <div className="item-title-preview-modern">
                  {proj.name}{' '}
                  {proj.technologies && `| ${proj.technologies}`}{' '}
                  {proj.link && `| ${proj.link}`}
                </div>
                {proj.description.some((d) => d.trim()) && (
                  <ul className="bullet-list-preview-modern">
                    {proj.description
                      .filter((d) => d.trim())
                      .map((desc, didx) => (
                        <li key={didx}>{desc}</li>
                      ))}
                  </ul>
                )}
              </div>
            ))}
        </div>
      )}

      {/* Technical Skills */}
      {(data.skills.technical ||
        data.skills.frameworks ||
        data.skills.tools) && (
        <div className="resume-section-preview">
          <h2 className="section-title-preview-modern">Technical Skills</h2>
          {data.skills.technical && (
            <div className="skill-line-preview-modern">
              <span className="skill-category-preview-modern">Languages:</span>{' '}
              {data.skills.technical}
            </div>
          )}
          {data.skills.tools && (
            <div className="skill-line-preview-modern">
              <span className="skill-category-preview-modern">Tools:</span>{' '}
              {data.skills.tools}
            </div>
          )}
          {data.skills.frameworks && (
            <div className="skill-line-preview-modern">
              <span className="skill-category-preview-modern">
                Frameworks:
              </span>{' '}
              {data.skills.frameworks}
            </div>
          )}
        </div>
      )}

      {/* Certifications */}
      {data.certifications.some((cert) => cert.name) && (
        <div className="resume-section-preview">
          <h2 className="section-title-preview-modern">Certifications</h2>
          {data.certifications
            .filter((cert) => cert.name)
            .map((cert, idx) => (
              <div key={idx} className="cert-item-preview">
                <span className="cert-name-preview">{cert.name}</span>
                {cert.issuer && ` | ${cert.issuer}`}
                {cert.date && ` | ${formatDate(cert.date)}`}
              </div>
            ))}
        </div>
      )}

      {/* Leadership */}
      {Array.isArray(data.leadership) &&
        data.leadership.filter((item) => item && item.trim()).length > 0 && (
          <div className="resume-section-preview">
            <h2 className="section-title-preview">
              Leadership / Extracurricular
            </h2>

            {data.leadership
              .filter((item) => item && item.trim())
              .map((item, idx) => (
                <div key={idx} className="leadership-item-preview">
                  {item}
                </div>
              ))}
          </div>
        )}
    </div>
  );
};

export default CreateResume;
