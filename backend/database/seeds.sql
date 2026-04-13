-- seeds.sql

-- Roles
INSERT INTO roles (name, description) VALUES 
('admin', 'Administrador total del sistema'),
('manager', 'Gestor de proyectos'),
('employee', 'Empleado regular');

-- BSC Perspectives (Typically 4 for Balanced Scorecard)
INSERT INTO perspectives (name, description, order_index) VALUES
('Financiera', 'Perspectiva relacionada con los ingresos y el rendimiento financiero', 1),
('Cliente', 'Perspectiva sobre la satisfacción del cliente y mercado', 2),
('Procesos Internos', 'Perspectiva de eficiencia operativa y calidad', 3),
('Aprendizaje y Crecimiento', 'Desarrollo de empleados y tecnología', 4);

-- Clientes de ejemplo
INSERT INTO clients (name, email, phone, address, client_type) VALUES 
('SolarCorp Inc.', 'contact@solarcorp.com', '555-1234', 'Avenida del Sol 1010', 'Corporate'),
('Gobierno Local Green', 'energy@goblocal.gob.mx', '555-4321', 'Plaza Principal', 'Government');

-- Proyectos de ejemplo
INSERT INTO projects (name, description, project_type, status, start_date, end_date, budget, client_id) VALUES
('Parque Eólico Viento Norte', 'Construcción y despliegue de 15 turbinas eólicas en la zona norte.', 'Wind', 'En progreso', '2026-01-10', '2026-12-30', 2500000.00, 1),
('Paneles Solares Central', 'Instalación de paneles fotovoltaicos para oficinas de gobierno.', 'Solar', 'Planteado', '2026-05-01', '2026-08-31', 850000.00, 2);

-- Indicadores de Ejemplo (BSC)
INSERT INTO indicators (name, description, perspective_id, unit, baseline, target, weight) VALUES
('Reducción de Costos Operativos', 'Reducción de gastos generales.', 1, '%', 0, 15, 1.0),
('Satisfacción de Cliente', 'Puntaje de encuestas de clientes post-proyecto.', 2, 'Puntos', 0, 95, 1.5),
('GWh Generados', 'Gigavatios-hora generados este periodo.', 3, 'GWh', 0, 500, 2.0);
