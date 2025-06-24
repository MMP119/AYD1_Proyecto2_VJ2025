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
  ADD COLUMN `PhotoPath`            VARCHAR(255)  AFTER `DateOfBirth`,
  ADD COLUMN `DpiPdfPath`           VARCHAR(255)  AFTER `PhotoPath`,
  ADD COLUMN `EmailVerificationToken` VARCHAR(100) AFTER `PasswordHash`,
  ADD COLUMN `IsEmailVerified`      ENUM('Yes','No') DEFAULT 'No' AFTER `EmailVerificationToken`,
  ADD COLUMN `PasswordResetToken`   VARCHAR(100)  AFTER `IsEmailVerified`,
  ADD COLUMN `PasswordResetExpiry`  DATETIME      AFTER `PasswordResetToken`;

-- 2. Empresas: foto de instalaciones, token/verificación email, fecha de aprobación
ALTER TABLE `Company`
  ADD COLUMN `InstallationPhotoPath` VARCHAR(255) AFTER `PasswordHash`,
  ADD COLUMN `EmailVerificationToken` VARCHAR(100) AFTER `InstallationPhotoPath`,
  ADD COLUMN `IsEmailVerified`       ENUM('Yes','No') DEFAULT 'No' AFTER `EmailVerificationToken`,
  ADD COLUMN `ApprovalDate`         DATETIME      AFTER `RegistrationDate`;

-- 3. Ofertas de trabajo: marca de urgencia
ALTER TABLE `Job`
  ADD COLUMN `IsUrgent` ENUM('Yes','No') DEFAULT 'No' AFTER `State`;
  ADD COLUMN 'IsModified' ENUM('Yes', 'No') DEFAULT 'No' AFTER `IsUrgent`;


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