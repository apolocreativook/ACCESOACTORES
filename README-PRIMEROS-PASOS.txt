APOLO CREATIVO — PORTAL PRIVADO (BASE INICIAL)
================================================

QUÉ INCLUYE
- Pantalla de ingreso con código individual.
- Dos códigos de ejemplo para probar el sistema.
- Redirección lógica al espacio de la producción asignada.
- Secciones: Mi guion, Ensayos, Documentación, Difusión, Indicaciones y Comunicaciones.
- Páginas institucionales comunes: Quiénes somos, Manifiesto, Acuerdo artístico y Preguntas frecuentes.
- Guiones preparados para mostrar texto y PDF privado.

CÓDIGOS DE PRUEBA
- jumara001 -> Un Domingo Insoportable
- laramara002 -> Antes de que me olvide

IMPORTANTE: Son códigos de demostración. Cambialos antes de publicar. Los nombres de integrantes son ejemplos.

REQUISITOS
- Node.js 20 o superior.
- Una cuenta/servicio de hosting compatible con Node (por ejemplo Render).

PRUEBA LOCAL
1. Descomprimí la carpeta.
2. Abrí una terminal dentro de apolo-portal.
3. Ejecutá: npm install
4. Copiá .env.example a .env y reemplazá SESSION_SECRET por una clave aleatoria larga.
5. Ejecutá: npm start
6. Abrí http://localhost:3000

CÓMO AGREGAR INTEGRANTES (ADMINISTRACIÓN MANUAL)
1. Generá el hash del nuevo código:
   npm run hash -- NUEVOCODIGO
2. Copiá el hash que aparece.
3. Abrí data/integrantes.json.
4. Agregá un objeto siguiendo este ejemplo:
   {
     "id": "participante-003",
     "name": "Nombre Apellido",
     "code_hash": "PEGAR_HASH",
     "production_id": "domingo-insoportable",
     "role": "Actor",
     "active": true
   }
5. Guardá el archivo y reiniciá el servidor.
Para desactivar un código, cambiá "active" a false.

CÓMO EDITAR EL CONTENIDO DE UNA OBRA
Editá data/producciones.json. Cada production_id debe coincidir con el de integrantes.json.
En cada sección podés modificar intro y text. Para publicar un PDF:
- Copiá el PDF a private/producciones/ID-DE-LA-OBRA/pdf/
- En la sección "guion", completá "pdf": "nombre-del-archivo.pdf"
El PDF se entrega mediante una ruta protegida por sesión.

SEGURIDAD Y PUBLICACIÓN
- No subas .env a GitHub.
- Configurá SESSION_SECRET como variable de entorno privada en Render.
- Usá HTTPS.
- Los códigos de ejemplo deben reemplazarse por códigos reales y sus hashes.
- No pongas guiones ni datos privados en la carpeta public.
- Esta primera versión no incluye panel de edición web, aceptación electrónica de acuerdos ni formulario de contacto conectado. Se pueden incorporar en una siguiente etapa.
- Para producción real, conviene añadir persistencia/backup, registro de auditoría y revisión de seguridad antes de cargar material confidencial.

NOTA SOBRE EL ACUERDO
El texto institucional incluido es solamente un borrador de estructura, no un contrato legal final. Debe revisarlo un abogado laboralista en Argentina según el funcionamiento real de Apolo y cada proyecto.
