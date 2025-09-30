import pandas as pd
import json

def crear_maestro_desde_excel(ruta_excel: str, nombre_hoja: str, ruta_json_salida: str):
    """
    Convierte una hoja de un archivo Excel de centros de costos a un formato JSON específico.

    Args:
        ruta_excel (str): La ruta del archivo de entrada .xlsx.
        nombre_hoja (str): El nombre de la hoja dentro del archivo Excel que contiene los datos.
        ruta_json_salida (str): La ruta donde se guardará el archivo JSON de salida.
    """
    try:
        # Lee la hoja especificada del archivo Excel.
        df = pd.read_excel(ruta_excel, sheet_name=nombre_hoja, dtype={'CentroCosto': int})

        # Preparamos el diccionario que contendrá todos los datos.
        json_final = {}

        # Iteramos sobre cada fila del DataFrame.
        for _, fila in df.iterrows():
            datos_fila = fila.to_dict()
            centro_costo_id = str(datos_fila['CentroCosto'])
            
            # Creamos un registro limpio, eliminando valores nulos o vacíos.
            registro_limpio = {
                clave: valor
                for clave, valor in datos_fila.items()
                if pd.notna(valor) and valor != ''
            }

            json_final[centro_costo_id] = registro_limpio

        # Guardamos el diccionario como un archivo JSON formateado.
        with open(ruta_json_salida, 'w', encoding='utf-8') as archivo_json:
            json.dump(json_final, archivo_json, indent=2, ensure_ascii=False)

        print(f"¡Éxito! El archivo '{ruta_json_salida}' ha sido generado correctamente desde el Excel.")

    except FileNotFoundError:
        print(f"Error: No se encontró el archivo en la ruta '{ruta_excel}'.")
    except Exception as e:
        print(f"Ocurrió un error inesperado: {e}")

# --- INSTRUCCIONES DE USO ---
# 1. Coloca tu archivo de Excel en la misma carpeta que este script.
# 2. Asegúrate de que el nombre del archivo y de la hoja de cálculo sean correctos.

archivo_entrada_excel = 'Maestro.xlsx'
# CAMBIA 'Hoja1' por el nombre real de tu hoja de cálculo si es diferente.
nombre_de_la_hoja = 'Hoja1' 
archivo_salida_json = 'centro_costos.json'

# 3. Llama a la función para realizar la conversión.
crear_maestro_desde_excel(archivo_entrada_excel, nombre_de_la_hoja, archivo_salida_json)