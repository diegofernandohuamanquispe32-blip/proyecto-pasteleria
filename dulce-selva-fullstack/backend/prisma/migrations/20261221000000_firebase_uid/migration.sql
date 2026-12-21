-- Identificador de Firebase para el ingreso con Google
ALTER TABLE "Usuario" ADD COLUMN "firebaseUid" TEXT;
CREATE UNIQUE INDEX "Usuario_firebaseUid_key" ON "Usuario"("firebaseUid");
