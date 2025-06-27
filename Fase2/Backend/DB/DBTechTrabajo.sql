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

-- Tabla de estados de la aplicación (Postulado, CV Visto, Finalista, Proceso Finalizado)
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

-- 1. Usuarios: foto, PDF de DPI, verificación de email, recuperación de contraseña
ALTER TABLE `User`
  ADD COLUMN `PhotoPath`            VARCHAR(255) ,
  ADD COLUMN `DpiPdfPath`           VARCHAR(255),
  ADD COLUMN `EmailVerificationToken` VARCHAR(100),
  ADD COLUMN `IsEmailVerified`      ENUM('Yes','No') DEFAULT 'No';

-- 2. Empresas: foto de instalaciones, token/verificación email, fecha de aprobación
ALTER TABLE `Company`
  ADD COLUMN `InstallationPhotoPath` VARCHAR(255) ,
  ADD COLUMN `EmailVerificationToken` VARCHAR(100) ,
  ADD COLUMN `IsEmailVerified`       ENUM('Yes','No') DEFAULT 'No' ,
  ADD COLUMN `ApprovalDate`         DATETIME;

-- 3. Ofertas de trabajo: marca de urgencia
ALTER TABLE `Job`
  ADD COLUMN `IsUrgent` ENUM('Yes','No') DEFAULT 'No' AFTER `State`,
  ADD COLUMN `IsModified` ENUM('Yes', 'No') DEFAULT 'No' AFTER `IsUrgent`;

-- 4. Tabla para recuperación de contraseña
CREATE TABLE `PasswordReset` (
  `ResetId`       INT AUTO_INCREMENT PRIMARY KEY,
  `UserId`        INT NOT NULL,
  `Token`         VARCHAR(100) NOT NULL,
  `ExpiresAt`     DATETIME       NOT NULL,
  `Used`          ENUM('Yes','No')  DEFAULT 'No',
  FOREIGN KEY (`UserId`) REFERENCES `User`(`UserId`) ON DELETE CASCADE
);

-- 5. Reportes de usuarios contra empresas
CREATE TABLE `CompanyReport` (
  `ReportId`      INT AUTO_INCREMENT PRIMARY KEY,
  `UserId`        INT NOT NULL,
  `CompanyId`     INT NOT NULL,
  `Category`      VARCHAR(50) NOT NULL,
  `Reason`        VARCHAR(100)         NOT NULL,
  `ReportDate`    DATETIME     DEFAULT CURRENT_TIMESTAMP,
  `Status`        ENUM('pending','resolved','rejected') DEFAULT 'pending',
  FOREIGN KEY (`UserId`)    REFERENCES `User`(`UserId`)    ON DELETE CASCADE,
  FOREIGN KEY (`CompanyId`) REFERENCES `Company`(`CompanyId`) ON DELETE CASCADE
);

-- 6. Reportes de empresas contra usuarios
CREATE TABLE `UserReport` (
  `ReportId`      INT AUTO_INCREMENT PRIMARY KEY,
  `CompanyId`     INT NOT NULL,
  `UserId`        INT NOT NULL,
  `Category`      VARCHAR(50) NOT NULL,
  `Reason`        VARCHAR(100)         NOT NULL,
  `ReportDate`    DATETIME     DEFAULT CURRENT_TIMESTAMP,
  `Status`        ENUM('pending','resolved','rejected') DEFAULT 'pending',
  FOREIGN KEY (`CompanyId`) REFERENCES `Company`(`CompanyId`) ON DELETE CASCADE,
  FOREIGN KEY (`UserId`)    REFERENCES `User`(`UserId`)    ON DELETE CASCADE
);

-- 7. Calificaciones de empresas por parte de usuarios
CREATE TABLE `CompanyRating` (
  `RatingId`      INT AUTO_INCREMENT PRIMARY KEY,
  `CompanyId`     INT NOT NULL,
  `UserId`        INT NOT NULL,
  `Rating`        TINYINT      NOT NULL CHECK (`Rating` BETWEEN 0 AND 5),
  `Comment`       VARCHAR(200)         NULL,
  `RatingDate`    DATETIME     DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`CompanyId`) REFERENCES `Company`(`CompanyId`) ON DELETE CASCADE,
  FOREIGN KEY (`UserId`)    REFERENCES `User`(`UserId`)    ON DELETE CASCADE
);


-- Insertar datos de ejemplo en la tabla User
INSERT INTO `User` (Name, LastName, CUI, Gender, Address, Phone, DateOfBirth, Email, PasswordHash, Active, IsEmailVerified) 
VALUES 
('Carlos', 'Gomez', '123456789012', 'Masculino', 'Calle Ficticia 123, Ciudad', '+56912345678', '1990-05-15', 'carlos.gomez@example.com', '$2a$12$GWOR7AZ1f3fgGChHy995Zu3fAQduz.vUVsUVqmwoUbhZjdtRRGBNm', 'Active', 'Yes'),
('Ana', 'Martinez', '987654321098', 'Femenino', 'Avenida Real 456, Ciudad', '+56987654321', '1985-08-30', 'ana.martinez@example.com', '$2a$12$GWOR7AZ1f3fgGChHy995Zu3fAQduz.vUVsUVqmwoUbhZjdtRRGBNm', 'Active', 'Yes');


-- Insertar datos de ejemplo en la tabla Company
INSERT INTO `Company` (CompanyName, NIT, Address, Phone, LineOfBusiness, Email, PasswordHash, State, IsEmailVerified)
VALUES 
('Tech Innovators', '9876543210987', 'Calle Innovadora 789, Silicon Valley', '+123456789', 'Software Development', 'contact@techinnovators.com', '$2a$12$GWOR7AZ1f3fgGChHy995Zu3fAQduz.vUVsUVqmwoUbhZjdtRRGBNm', 'approved', 'Yes'),
('Global Solutions', '1234567890123', 'Avenida Empresarial 123, Ciudad', '+1987654321', 'Consulting', 'contact@globalsolutions.com', '$2a$12$GWOR7AZ1f3fgGChHy995Zu3fAQduz.vUVsUVqmwoUbhZjdtRRGBNm', 'pending', 'Yes');


-- Insertar datos de ejemplo en la tabla administrator
INSERT INTO `Administrator` (User, PasswordHash, Email)
VALUES 
('admin1', '$2a$12$GWOR7AZ1f3fgGChHy995Zu3fAQduz.vUVsUVqmwoUbhZjdtRRGBNm', 'admin1@company.com'),
('admin2', '$2a$12$GWOR7AZ1f3fgGChHy995Zu3fAQduz.vUVsUVqmwoUbhZjdtRRGBNm', 'admin2@company.com');


-- Insertar datos de ejemplo en la tabla area
INSERT INTO `Area` (AreaName)
VALUES 
('Desarrollo de Software'),
('Consultoría IT'),
('Recursos Humanos');

-- Insertar datos de ejemplo en la tabla trabajo
INSERT INTO `Job` (CompanyId, AreaId, JobName, Location, Salary, TypeOfContract, WorkDay, Mode, Description)
VALUES 
(1, 1, 'Desarrollador Backend', 'Silicon Valley', 50000.00, 'indefinite', 'full time', 'in person', 'Desarrollador backend para proyectos de alto impacto en la industria tecnológica'),
(2, 2, 'Consultor IT', 'Ciudad de México', 45000.00, 'temporary', 'full time', 'remote', 'Consultoría en procesos de transformación digital y estrategia IT');


-- Insertar datos de ejemplo en la tabla PositionRequirement
INSERT INTO `PositionRequirement` (JobId, MinimumEducation, YearsOfExperience, languages, MinimunAge, MaximunAge)
VALUES 
(1, 'Ingeniería en Sistemas', 3, 'Inglés, Español', 22, 40),
(2, 'Licenciatura en Informática', 5, 'Inglés', 25, 50);


-- Insertar datos de ejemplo en la tabla CV
INSERT INTO `CV` (UserId, PathArchive)
VALUES 
(1, '/cv/carlos_gomez_cv.pdf'),
(2, '/cv/ana_martinez_cv.pdf');


-- Insertar datos de ejemplo en la tabla StatesApplication
INSERT INTO `StatesApplication` (StateName)
VALUES 
('Postulado'),
('CV Visto'),
('Finalista'),
('Proceso Finalizado');

-- Insertar datos de ejemplo en la tabla JobApplication
INSERT INTO `JobApplication` (UserId, JobId, CVId, ApplicationStatus)
VALUES 
(1, 1, 1, 1),  -- Carlos aplicó para Desarrollador Backend
(2, 2, 2, 2);  -- Ana aplicó para Consultor IT


-- Insertar datos de ejemplo en la tabla CompanyReport
INSERT INTO `CompanyReport` (UserId, CompanyId, Category, Reason)
VALUES 
(1, 2, 'Fraude', 'La empresa no cumplió con lo prometido en los términos del trabajo'),
(2, 1, 'Mala experiencia', 'El proceso de selección fue demasiado largo y complicado');


-- Insertar datos de ejemplo en la tabla CompanyRating
INSERT INTO `CompanyRating` (CompanyId, UserId, Rating, Comment)
VALUES 
(1, 1, 4, 'Excelente empresa para trabajar, aunque el proceso de contratación podría mejorar'),
(2, 2, 3, 'Buena empresa, pero falta mejorar la comunicación interna');

-- Insertar datos de ejemplo en la tabla UserReport
INSERT INTO `UserReport` (CompanyId, UserId, Category, Reason)
VALUES 
(1, 2, 'Comportamiento inapropiado', 'El usuario no se presentó a la entrevista sin avisar previamente'),
(2, 1, 'Fraude', 'El usuario intentó falsificar su CV durante el proceso de selección');

-- Insertar datos de ejemplo en la tabla AutenticationLogAdmin
INSERT INTO AutenticationLogAdmin (AdminId, ArchivePasswordHash)
VALUES 
(1, '4ea934efc8e9760a84854a8ffce272790778c39bdd5e534047cc963bcc59db4a'),
(2, '4ea934efc8e9760a84854a8ffce272790778c39bdd5e534047cc963bcc59db4a');

-- SELECT * FROM ADMINISTRATOR;
-- SELECT * FROM AREA;
-- SELECT * FROM AUTENTICATIONLOGADMIN;
-- SELECT * FROM COMPANY;
-- SELECT * FROM CV;
-- SELECT * FROM JOB;
-- SELECT * FROM POSITIONREQUIREMENT;
-- SELECT * FROM STATESAPPLICATION;
-- SELECT * FROM USER;
-- SELECT * FROM COMPANYREPORT;
-- SELECT * FROM COMPANYRATING;
-- SELECT * FROM PASSWORDRESET;
-- SELECT * FROM USERREPORT;