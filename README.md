# Portal de Gestión de Energías Renovables

Este proyecto es una plataforma integral para la gestión de proyectos de energía renovable, que incluye módulos de ERP, Balanced Scorecard (BSC), gestión de contenidos y control de acceso basado en roles (RBAC).

## Estructura del Proyecto

- `frontend/`: Aplicación React (Vite/Tailwind CSS).
- `backend/`: Servidor Node.js (Express + PostgreSQL).
- `database/`: Scripts SQL para el esquema y los datos iniciales (seeds).

---

## Requisitos Previos

- **Node.js** (v16 o superior)
- **PostgreSQL** (v12 o superior)
- **npm** (gestor de paquetes)

---

## Configuración y Puesta en Marcha

### 1. Configuración de la Base de Datos

El proyecto utiliza PostgreSQL. Para inicializar la base de datos y cargar los datos de prueba (roles, permisos, usuarios iniciales), sigue estos pasos:

1. Asegúrate de que PostgreSQL esté corriendo en tu máquina.
2. Ve a la carpeta del backend:
   ```bash
   cd backend
   ```
3. Instala las dependencias:
   ```bash
   npm install
   ```
4. Ejecuta el script de inicialización automática:
   ```bash
   node init_db.js
   ```
   *Este script creará la base de datos `renewable_energy_portal_dev`, cargará el esquema y los datos iniciales (seeds).*

---

### 2. Ejecución del Backend

Desde la carpeta `backend/`:

1. Asegúrate de tener el archivo `.env` configurado (puedes copiar el `.env.example`).
2. Inicia el servidor en modo desarrollo:
   ```bash
   npm run dev
   ```
   *El servidor correrá en: `http://localhost:3001`*

---

### 3. Ejecución del Frontend

Abre una nueva terminal y ve a la carpeta `frontend/`:

1. Instala las dependencias:
   ```bash
   cd frontend
   ```
2. Inicia la aplicación:
   ```bash
   npm start
   ```
   *La aplicación web se abrirá en: `http://localhost:3000`*

---

## Credenciales de Prueba

Para entrar al sistema por primera vez, utiliza las siguientes credenciales:

- **Email**: `admin@admin.com`
- **Password**: `admin123`

---

## Páginas del Frontend (Interfaz de Usuario)

La aplicación cuenta con las siguientes páginas (módulos frontend):

- **DashboardPage**: Panel principal de control y resumen general tras el inicio de sesión.
- **LoginPage**: Pantalla de autenticación y entrada al sistema.
- **RegisterPage**: Pantalla de registro para nuevos usuarios.
- **ProfilePage**: Gestión del perfil personal y preferencias de usuario (accesibilidad).
- **UsersPage**: Gestión de usuarios (CRUD) y control de accesos basado en roles (RBAC).
- **ProjectsPage**: Módulo ERP para la administración de proyectos energéticos.
- **ClientsPage**: Módulo de gestión y facturación de la cartera de clientes.
- **BscPage**: Visualización y gestión del Balanced Scorecard (perspectivas estratégicas y KPIs).
- **ContentsPage**: Módulo de creación y administración de artículos informativos y noticias.
- **DocumentsPage**: Gestión de almacenamiento, subida y compartición de documentos (Drive corporativo).
- **ReportsPage**: Panel especializado de reportes del sistema (actividad, uso de almacenamiento, estadísticas, etc.).

---

## Funciones del Backend (API REST)

El servidor de Node.js expone la siguiente lógica y funcionalidades de negocio a través de la API:

### 🔐 Autenticación (`authRoutes`)
- `POST /api/auth/register` - Registro e inicialización de nuevo usuario.
- `POST /api/auth/login` - Inicio de sesión y asignación de tokens JWT.
- `POST /api/auth/logout` - Revocación de sesión.
- `GET /api/auth/me` - Consulta segura del usuario autenticado en la sesión en curso.

### 👥 Gestión de Usuarios (`userRoutes`)
- `GET /api/users` - Obtener lista de todos los usuarios registrados (para perfiles administrativos).
- `GET /api/users/:id` - Obtener detalles de un usuario en específico.
- `POST /api/users` - Creación de usuario designando rol.
- `PUT /api/users/:id` - Modificar información general y rol de los usuarios.
- `DELETE /api/users/:id` - Expulsión / eliminación del usuario de la plataforma.
- `PUT /api/users/profile` / `PUT /api/users/profile/password` - Gestión del propio perfil personal de quién tiene la sesión y su contraseña.
- `POST /api/users/:id/change-password` - Forzar el cambio de clave de otro usuario por orden administrativa.

### 🏗️ Gestión de Proyectos (`projectRoutes`)
- `GET /api/projects` - Listar portafolio completo de proyectos y estados.
- `GET /api/projects/:id` - Ver ficha en detalle de un proyecto específico.
- `POST /api/projects` - Formulario de registro de nuevo proyecto.
- `PUT /api/projects/:id` - Edición técnica y general de proyectos en curso.
- `DELETE /api/projects/:id` - Borrado de proyecto del portafolio.

### 📋 Gestión de Tareas de Proyectos (`taskRoutes`)
- `GET /api/tasks/project/:projectId` - Mostrar historial de cronogramas y tareas de un proyecto particular.
- `POST /api/tasks` - Asignar o definir una subtarea al proyecto.
- `PUT /api/tasks/:id` / `DELETE /api/tasks/:id` - Actualización de avances organizacionales o limpieza de tareas.

### 💼 Base de Clientes (`clientRoutes`)
- `GET /api/clients` - Listado analítico de todos los clientes de la empresa.
- `GET /api/clients/:id` - Información completa y corporativa del cliente.
- `POST /api/clients` - Adición de clientes empresariales/particulares al ERP.
- `PUT /api/clients/:id` / `DELETE /api/clients/:id` - Mantenimiento general de los clientes en base de datos.

### 📊 Balanced Scorecard (`bscRoutes`)
- `GET /api/bsc/perspectives` - Consultar las 4 dimensiones BSC de desempeño estructural.
- `POST /api/bsc/indicators` - Añadir un monitor clave de rendimiento KPI.
- `POST /api/bsc/indicators/value` - Alimentar métricas actuales según las evaluaciones reportadas de un indicador.
- `DELETE /api/bsc/indicators/:id` - Supresión de indicadores de cálculo.

### 📝 CMS & Contenidos (`contentRoutes`)
- `GET /api/contents` / `GET /api/contents/:id` - Carga de todo el flujo y material informativo/noticias.
- `POST /api/contents` - Guardar y pre-postear artículo dentro del portal.
- `PUT /api/contents/:id` - Ajustar un documento en la editora de texto del portal.
- `DELETE /api/contents/:id` - Retiro del post visible.
- `POST /api/contents/:id/publish` - Cambiar transiciones de estado de "Borrador" a "Público".

### 📁 Control Documental (`documentRoutes`)
- `GET /api/documents` - Entrar al explorador general web de nube documental.
- `GET /api/documents/:id` - Ver metadatos detallados como autor/tamaño.
- `POST /api/documents` - Proceso de `upload` (subida física del fichero binario).
- `GET /api/documents/:id/download` - Facilitar vía Web-Stream la descarga de PDF, Word, de forma remota.
- `POST /api/documents/:id/share` - Herramienta de compartición/enlaces.
- `DELETE /api/documents/:id` - Supresión destructiva limpia del archivo en almacenamiento del servidor.

### 📈 Reportes e Inteligencia (`reportRoutes`)
- `GET /api/reports/dashboard-stats` - Proveer widget dinámico global del Dashboard.
- `GET /api/reports/users-by-role` / `GET /api/reports/top-documents` - Generación de histogramas visuales.
- `GET /api/reports/user-activity` / `GET /api/reports/audit-log` - Panel seguro de seguridad para observar interacciones de manipulación de la DB del personal.
- `GET /api/reports/contents` / `GET /api/reports/storage` - Recolección para uso de almacenamiento digital por departamento.
