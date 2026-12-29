CREATE TABLE
    careers (
        id INT PRIMARY KEY AUTO_INCREMENT,
        experience_time VARCHAR(100) NOT NULL,
        experience_time_type VARCHAR(100) NOT NULL,
        job_title VARCHAR(200) NOT NULL,
        required_skills TEXT NOT NULL,
        job_description TEXT NOT NULL,
        job_responsibilities TEXT NOT NULL,
        deadline DATETIME NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

CREATE TABLE
    skills (
        id INT PRIMARY KEY AUTO_INCREMENT,
        skill_name VARCHAR(200) NOT NULL
    );

CREATE TABLE
    career_skills (
        id INT PRIMARY KEY AUTO_INCREMENT,
        career_id INT NOT NULL,
        skill_id INT NOT NULL,
        FOREIGN KEY (career_id) REFERENCES careers (id) ON DELETE CASCADE,
        FOREIGN KEY (skill_id) REFERENCES skills (id)
    );

CREATE TABLE
    job_post_responses (
        id INT PRIMARY KEY AUTO_INCREMENT,
        responder_name VARCHAR(200) NOT NULL,
        country VARCHAR(200) NOT NULL,
        email VARCHAR(220) NOT NULL,
        phone VARCHAR(200) DEFAULT NULL,
        portfolio_link TEXT NOT NULL,
        cv_link TEXT DEFAULT NULL,
        cv_file_path TEXT DEFAULT NULL,
        additional_details TEXT DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        job_id INT,
        FOREIGN KEY (job_id) REFERENCES careers (id) ON DELETE CASCADE
    );

-- cv file upload part from career section
CREATE TABLE
    uploaded_cvs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        file_path TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        job_id INT NOT NULL,
        FOREIGN KEY (job_id) REFERENCES careers (id) ON DELETE CASCADE
    );