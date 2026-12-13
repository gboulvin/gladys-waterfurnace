# WaterFurnace

Bombas de calor geotérmicas WaterFurnace: modo, temperaturas, potencia y estado en Gladys.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **WaterFurnace** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** e introduzca el correo y la contraseña de su cuenta WaterFurnace Symphony (sitio web o app). Opcionalmente cambie el intervalo de actualización (de 60 a 3600 segundos, 300 por defecto). Guarde y haga clic en **Probar la conexión**: la integración indica cuántas bombas de calor encontró.

La integración lee la nube de WaterFurnace, por lo que necesita conexión a internet. Es de solo lectura: nunca modifica los ajustes de su unidad.

## Uso

Abra la pestaña de descubrimiento de **dispositivos**: se ofrece un dispositivo por cada bomba de calor de su cuenta. Al añadirlo obtiene temperatura y humedad de la sala, consignas de calefacción y refrigeración, temperaturas del agua de entrada, del agua de salida y del aire de salida, cinco potencias (total, compresor, ventilador, calefacción auxiliar, bomba del circuito) y el modo de funcionamiento como texto. Las temperaturas llegan en °F y Gladys las convierte a su unidad.

## Escenas y paneles

- **Disparador «Modo de funcionamiento cambiado»**: se dispara cuando una bomba cambia de modo. Variables: nombre de la bomba, nuevo modo, modo anterior.
- **Disparador «Bomba de calor sin conexión»**: se dispara una vez cuando una bomba deja de responder a la nube. Variable: nombre de la bomba.
- **Acción «Actualizar una bomba de calor»**: lee la nube ahora. Salidas: unidad en línea, modo de funcionamiento.
- **Widget «Bomba de calor»**: temperatura de la sala, potencia, modo, conexión y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-waterfurnace/issues).
