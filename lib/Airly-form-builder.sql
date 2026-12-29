CREATE TABLE
    forms (
        id INT AUTO_INCREMENT PRIMARY KEY,
        form_title VARCHAR(200),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

CREATE TABLE
    form_fields (
        id INT AUTO_INCREMENT PRIMARY KEY,
        field_type VARCHAR(30) NOT NULL,
        field_name VARCHAR(200) NOT NULL,
        placeholder VARCHAR(255),
        is_required BOOLEAN,
        sort_order INT,
        optional_text VARCHAR(255),
        form_id INT NOT NULL,
        FOREIGN KEY (form_id) REFERENCES forms (id) ON DELETE CASCADE
    );

-- recording generic form responses
CREATE TABLE
    form_responses (
        id INT AUTO_INCREMENT PRIMARY KEY,
        field_response TEXT,
        response_id VARCHAR(255) NOT NULL,
        response_time DATETIME NOT NULL,
        form_id INT NOT NULL,
        field_id INT NOT NULL,
        FOREIGN KEY (form_id) REFERENCES forms (id) ON DELETE CASCADE,
        FOREIGN KEY (field_id) REFERENCES form_fields (id) ON DELETE CASCADE
    );

CREATE TABLE
    radio_and_checkbox (
        id INT PRIMARY KEY AUTO_INCREMENT,
        option_name VARCHAR(255) NOT NULL,
        sort_order INT NOT NULL,
        field_id INT NOT NULL,
        form_id INT NOT NULL,
        FOREIGN KEY (field_id) REFERENCES form_fields (id) ON DELETE CASCADE,
        FOREIGN KEY (form_id) REFERENCES forms (id) ON DELETE CASCADE
    );

CREATE TABLE
    airly_forms_file_uploads (
        id INT PRIMARY KEY AUTO_INCREMENT,
        saved_file_name VARCHAR(255) NOT NULL,
        original_file_name TEXT NOT NULL,
        field_id INT NOT NULL,
        form_id INT NOT NULL,
        FOREIGN KEY (field_id) REFERENCES form_fields (id) ON DELETE CASCADE,
        FOREIGN KEY (form_id) REFERENCES forms (id) ON DELETE CASCADE
    );

-- updated till here...
-- Career feature related code.....
-- keep track of which form is being used as the career form
CREATE TABLE
    career_form (
        id INT AUTO_INCREMENT PRIMARY KEY,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        form_id INT NOT NULL,
        FOREIGN KEY (form_id) REFERENCES forms (id) ON DELETE CASCADE
    );

-- record career form responses according to the new dynmic form schema
CREATE TABLE
    career_form_responses (
        id INT AUTO_INCREMENT PRIMARY KEY,
        field_name VARCHAR(255) NOT NULL,
        field_response TEXT,
        response_id VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        form_id INT NOT NULL,
        job_id INT NOT NULL,
        FOREIGN KEY (job_id) REFERENCES careers (id) ON DELETE CASCADE,
        FOREIGN KEY (form_id) REFERENCES forms (id) ON DELETE CASCADE
    );

-- updated till here