CREATE DATABASE IF NOT EXISTS TechTrabajo;

USE TechTrabajo;

-- Tabla de Usuarios
CREATE TABLE User (
    UserId INT AUTO_INCREMENT PRIMARY KEY,
    Name  VARCHAR(50),
    LastName VARCHAR(50),
    CUI VARCHAR(20) UNIQUE,
    Gender ENUM('Masculino','Femenino'),
    Address VARCHAR(150),
    Phone VARCHAR(20),
    DateOfBirth DATE,
    Email VARCHAR(100) UNIQUE,
    PasswordHash VARCHAR(255),
    Active ENUM('Active','Disabled') DEFAULT 'Active',
    RegistrationDate DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de Empresas
CREATE TABLE Company (
    CompanyId INT AUTO_INCREMENT PRIMARY KEY,
    CompanyName VARCHAR(100),
    NIT VARCHAR(20) UNIQUE,
    Address VARCHAR(100),
    Phone VARCHAR(20),
    LineOfBusiness VARCHAR(50),
    Email VARCHAR(100) UNIQUE,
    PasswordHash VARCHAR(255),
    State ENUM('pending','approved','rejected') DEFAULT 'pending',
    RegistrationDate DATETIME DEFAULT CURRENT_TIMESTAMP
);



-- Tabla de Administradores
CREATE TABLE Administrator (
    AdminId INT AUTO_INCREMENT PRIMARY KEY,
    User VARCHAR(50) UNIQUE,
    PasswordHash VARCHAR(255),
    Email VARCHAR(100)
);

-- Log de autenticación doble de administrador
CREATE TABLE AutenticationLogAdmin (
    LogId INT AUTO_INCREMENT PRIMARY KEY,
    AdminId INT,
    Date DATETIME DEFAULT CURRENT_TIMESTAMP,
    ArchivePasswordHash VARCHAR(255),
    FOREIGN KEY (AdminId) REFERENCES Administrator(AdminId)
);

-- Tabla de Áreas
CREATE TABLE Area (
    AreaId INT AUTO_INCREMENT PRIMARY KEY,
    AreaName VARCHAR(50)
);

-- Tabla de Puestos de Trabajo
CREATE TABLE Job (
    JobId INT AUTO_INCREMENT PRIMARY KEY,
    CompanyId INT,
    AreaId INT,
    JobName VARCHAR(100),
    Location VARCHAR(100),
    Salary DECIMAL(10,2),
    TypeOfContract ENUM('indefinite','temporary'),
    WorkDay ENUM('full time','half-time'),
    Mode ENUM('in person','remote','hybrid'),
    Description VARCHAR(150),
    PublicationDate DATETIME DEFAULT CURRENT_TIMESTAMP,
    State ENUM('active','finalized','canceled') DEFAULT 'active',
    FOREIGN KEY (CompanyId) REFERENCES Company(CompanyId),
    FOREIGN KEY (AreaId) REFERENCES Area(AreaId)
);

-- Tabla de Requerimientos de cada puesto
CREATE TABLE PositionRequirement (
    ReqID INT AUTO_INCREMENT PRIMARY KEY,
    JobId INT,
    MinimumEducation VARCHAR(100),
    YearsOfExperience INT,
    languages VARCHAR(100),
    MinimunAge INT,
    MaximunAge INT,
    FOREIGN KEY (JobId) REFERENCES Job(JobId)
);

-- Tabla de CVs subidos por usuarios
CREATE TABLE CV (
    CVId INT AUTO_INCREMENT PRIMARY KEY,
    UserId INT,
    PathArchive VARCHAR(255),
    UploadDate DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (UserId) REFERENCES User(UserId)
);

-- Tabla de estados de la aplicación (postulado, CV visto, finalista, proceso finalizado)
CREATE TABLE StatesApplication (
    StateID INT AUTO_INCREMENT PRIMARY KEY,
    StateName VARCHAR(30) UNIQUE
);

-- Tabla de aplicaciones de empleo
CREATE TABLE JobApplication (
    ApplicationJobId INT AUTO_INCREMENT PRIMARY KEY,
    UserId INT,
    JobId INT,
    CVId INT,
    ApplicationDate DATETIME DEFAULT CURRENT_TIMESTAMP,
    ApplicationStatus INT,
    LastUpdateDate DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (UserId) REFERENCES User(UserId),
    FOREIGN KEY (JobId) REFERENCES Job(JobId),
    FOREIGN KEY (CVId) REFERENCES CV(CVId),
    FOREIGN KEY (ApplicationStatus) REFERENCES StatesApplication(StateID)
);

-- Insertar datos en la tabla de Usuarios
INSERT INTO User (Name, LastName, CUI, Gender, Address, Phone, DateOfBirth, Email, PasswordHash, Active)
VALUES 
('Carlos', 'García', '123456789', 'Masculino', 'Av. Reforma 123, Ciudad', '555123456', '1990-05-10', 'carlos.garcia@email.com', '$2a$12$bEvPGYfR5K70xotQQolE6O5ayuGRwhd1Npl3PmE8sMzUf8W2tK.v.', 'Active'),
('Ana', 'Lopez', '987654321', 'Femenino', 'Calle 7, Zona 5', '555987654', '1992-07-25', 'ana.lopez@email.com', '$2a$12$bEvPGYfR5K70xotQQolE6O5ayuGRwhd1Npl3PmE8sMzUf8W2tK.v.', 'Active');

-- Insertar datos en la tabla de Empresas
INSERT INTO Company (CompanyName, NIT, Address, Phone, LineOfBusiness, Email, PasswordHash, State)
VALUES 
('TechSolutions', '123456789012', 'Calle 5, Zona 3', '555234567', 'Tecnología', 'contact@techsolutions.com', '$2a$12$bEvPGYfR5K70xotQQolE6O5ayuGRwhd1Npl3PmE8sMzUf8W2tK.v.', 'approved'),
('GlobalCorp', '987654321098', 'Calle 10, Zona 1', '555876543', 'Consultoría', 'contact@globalcorp.com', '$2a$12$bEvPGYfR5K70xotQQolE6O5ayuGRwhd1Npl3PmE8sMzUf8W2tK.v.', 'pending');

-- Insertar datos en la tabla de Administradores
INSERT INTO Administrator (User, PasswordHash, Email)
VALUES 
('admin1', '$2a$12$bEvPGYfR5K70xotQQolE6O5ayuGRwhd1Npl3PmE8sMzUf8W2tK.v.', 'admin1@email.com'),
('admin2', '$2a$12$bEvPGYfR5K70xotQQolE6O5ayuGRwhd1Npl3PmE8sMzUf8W2tK.v.', 'admin2@email.com');

-- Insertar datos en la tabla de Autenticación de Admin
INSERT INTO AutenticationLogAdmin (AdminId, ArchivePasswordHash)
VALUES 
(1, '4ea934efc8e9760a84854a8ffce272790778c39bdd5e534047cc963bcc59db4a'),
(2, '4ea934efc8e9760a84854a8ffce272790778c39bdd5e534047cc963bcc59db4a');

-- Insertar datos en la tabla de Áreas
INSERT INTO Area (AreaName)
VALUES 
('Desarrollo de Software'),
('Recursos Humanos'),
('Marketing');

-- Insertar datos en la tabla de Puestos de Trabajo
INSERT INTO Job (CompanyId, AreaId, JobName, Location, Salary, TypeOfContract, WorkDay, Mode, Description, State)
VALUES 
(1, 1, 'Desarrollador Backend', 'Ciudad de Guatemala', 5000.00, 'indefinite', 'full time', 'in person', 'Desarrollo de servicios backend', 'active'),
(2, 2, 'Especialista en Recursos Humanos', 'Ciudad de Guatemala', 3500.00, 'temporary', 'half-time', 'remote', 'Gestión de personal y procesos de selección', 'active');

-- Insertar datos en la tabla de Requerimientos de cada puesto
INSERT INTO PositionRequirement (JobId, MinimumEducation, YearsOfExperience, languages, MinimunAge, MaximunAge)
VALUES 
(1, 'Ingeniería en Sistemas', 3, 'Inglés, Español', 22, 35),
(2, 'Licenciatura en Psicología', 2, 'Español', 25, 45);

-- Insertar datos en la tabla de CVs subidos por usuarios
INSERT INTO CV (UserId, PathArchive)
VALUES 
(1, '/cvs/cv_carlos.pdf'),
(2, '/cvs/cv_ana.pdf');

-- Insertar datos en la tabla de Estados de la aplicación
INSERT INTO StatesApplication (StateName)
VALUES 
('Postulado'),
('CV Visto'),
('Finalista'),
('Proceso Finalizado');

-- Insertar datos en la tabla de Aplicaciones de Empleo
INSERT INTO JobApplication (UserId, JobId, CVId, ApplicationStatus)
VALUES 
(1, 1, 1, 1),  -- Carlos aplicó para el trabajo de Desarrollador Backend
(2, 2, 2, 2);  -- Ana aplicó para el trabajo de Especialista en Recursos Humanos




-- SELECT * FROM Company;