# Mi catálogo de películas
G 03 PYLP 2026
- Dos Santos Axel Joan
- Mittelstedt Gabriel Leonardo
- Escalada Ezequiel Leandro
- Rodriguez Kevin


Aplicación web sencilla para practicar Firebase Authentication y un CRUD con Cloud Firestore. Cada usuario puede administrar su propio catálogo.

## Preparación en Firebase

1. Creá un proyecto Firebase propio desde la consola.
2. En **Authentication > Sign-in method**, habilitá **Correo electrónico/contraseña**.
3. En **Firestore Database**, creá una base de datos.
4. Registrá una aplicación web en la configuración del proyecto y copiá sus datos en `firebase-config.js`.
5. Si todavía no tenés Firebase CLI, instalalo con `npm install -g firebase-tools`.
6. Desde una terminal, entrá a esta carpeta y ejecutá:

   ```powershell
   firebase login
   firebase use --add
   firebase deploy --only firestore:rules,hosting
   ```

   Al elegir el proyecto con `firebase use --add`, seleccioná el proyecto que acabás de crear.

## Prueba de la aplicación

1. Abrí la dirección de Hosting que informa Firebase al terminar el despliegue.
2. Elegí **Crear una**, registrá una cuenta e iniciá sesión.
3. Agregá una película y probá editarla y eliminarla.
4. Cerrá sesión y registrá otro usuario para comprobar que cada cuenta tiene su propia lista.

