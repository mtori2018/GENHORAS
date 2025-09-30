import React, { useState } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import html2canvas from 'html2canvas';
import { FiDownload, FiLoader } from 'react-icons/fi';

const PdfGenerator = ({ data, chartData, className, reportDetails }) => {
  const [isGenerating, setIsGenerating] = useState(false);

  const generatePDF = async () => {
    setIsGenerating(true);
    try {
      const doc = new jsPDF();
      let y = 10; // Posición vertical inicial para la primera página

      // Añadir logo en la primera página
      const img = new Image();
      img.src = '/FRONTEND/src/components/layout/logo.png'; // Ruta al logo de Rosen
      img.onload = () => {
        doc.addImage(img, 'PNG', 15, 10, 30, 15); // Posición y tamaño del logo
      };

      // Primera página: Plantilla de informe
      doc.setFontSize(24);
      doc.text('Informe de Análisis de Puntualidad', 105, y, { align: 'center' });
      y += 20;

      doc.setFontSize(12);
      doc.text('Fecha de Generación:', 20, y);
      doc.text(new Date().toLocaleDateString(), 70, y);
      y += 10;

      // Añadir detalles de los filtros aplicados
      if (reportDetails) {
        doc.setFontSize(12);
        doc.text('Filtros Aplicados:', 20, y);
        y += 7;
        if (reportDetails.fechaConsultada) {
          doc.text(`- Fecha Consultada: ${reportDetails.fechaConsultada}`, 25, y);
          y += 7;
        }
        if (reportDetails.periodoTexto) {
          doc.text(`- Período Analizado: ${reportDetails.periodoTexto}`, 25, y);
          y += 7;
        }
        if (reportDetails.centroCosto) {
          doc.text(`- Centro de Costo: ${reportDetails.centroCosto}`, 25, y);
          y += 7;
        }
        if (reportDetails.negocio) {
          doc.text(`- Negocio: ${reportDetails.negocio}`, 25, y);
          y += 7;
        }
        if (reportDetails.unidadProd) {
          doc.text(`- Unidad de Producción: ${reportDetails.unidadProd}`, 25, y);
          y += 7;
        }
        y += 10; // Espacio después de los filtros

        // Función auxiliar para crear filas de tabla y manejar datos nulos
        const createTableRows = () => {
          const {
            totalRegistros,
            registrosConHorarios,
            puntualidadRegistros,
            porcentajePuntualidadGeneral,
            promedioMinutosAtraso,
            totalTrabajadores,
            totalLlegadasTardias,
          } = reportDetails;

          const pRegistros = puntualidadRegistros || {};
          const safeNumber = (val, digits = 1) => {
            if (typeof val !== 'number' || Number.isNaN(val)) {
              return (0).toFixed(digits);
            }
            // Si el número es entero, no mostrar decimales
            if (val % 1 === 0) {
              return val.toString();
            }
            return val.toFixed(digits);
          };

          return [
            ['Total de Trabajadores', totalTrabajadores || 0],
            ['Total de Registros', totalRegistros || 0],
            ['Registros con Horarios', registrosConHorarios || 0],
            ['Porcentaje Puntualidad General', `${safeNumber(porcentajePuntualidadGeneral)}%`],
            ['Promedio de Atraso (minutos)', safeNumber(promedioMinutosAtraso)],
            ['Llegadas Tardías', totalLlegadasTardias || 0],
          ];
        };

        doc.setFontSize(14);
        doc.text('Resumen del Análisis de Puntualidad', 14, y);
        y += 15;

        autoTable(doc, {
          startY: y,
          head: [['Parámetro', 'Valor']],
          body: createTableRows(),
          theme: 'striped',
          headStyles: { fillColor: [41, 128, 185], textColor: 255, fontStyle: 'bold' },
          margin: { top: 10 },
          didDrawPage: (data) => {
            y = data.cursor.y; // Actualizar 'y' para la siguiente sección
          }
        });

        y = doc.lastAutoTable.finalY + 15; // Espacio después de la tabla
      }

      doc.addPage(); // Añadir una nueva página para el contenido principal

      doc.setFontSize(14);
      doc.text('Visualización de Gráficos de Análisis de Puntualidad', 14, 15);
      doc.setFontSize(10);
      doc.text('A continuación se presentan los gráficos generados a partir de los datos analizados, ofreciendo una representación visual de la puntualidad y los patrones de asistencia.', 14, 25);
      
      // Contenido principal que contiene todos los gráficos
      const pdfContent = document.getElementById('pdf-content');

      if (pdfContent) {
        const originalWidth = pdfContent.style.width;
        const historySection = document.getElementById('historial-detallado-section');
        try {
          // Ocultar la sección de historial detallado
          if (historySection) historySection.style.display = 'none';

          // Forzar un ancho fijo para estandarizar la captura
          pdfContent.style.width = '1920px';
          
          // Esperar un momento para asegurar que todos los gráficos estén renderizados con el nuevo ancho
          await new Promise(resolve => setTimeout(resolve, 500));

          const canvas = await html2canvas(pdfContent, {
            scale: 2, // Aumentar la escala para mejor calidad de imagen
            useCORS: true,
            windowWidth: 1920 // Simular una ventana de 1920px de ancho
          });
          
          // Restaurar el ancho original del contenedor y la visibilidad de la sección
          pdfContent.style.width = originalWidth;
          if (historySection) historySection.style.display = 'block';

          const imgData = canvas.toDataURL('image/jpeg', 0.9);
          const pdfWidth = doc.internal.pageSize.getWidth();
          const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
          let heightLeft = pdfHeight;
          let position = 0;

          doc.addImage(imgData, 'JPEG', 0, position, pdfWidth, pdfHeight);
          heightLeft -= doc.internal.pageSize.getHeight();

          while (heightLeft > 0) {
            position = heightLeft - pdfHeight;
            doc.addPage();
            doc.addImage(imgData, 'JPEG', 0, position, pdfWidth, pdfHeight);
            heightLeft -= doc.internal.pageSize.getHeight();
          }

        } catch (error) {
          console.error('Error al capturar pdfContent:', error);
          // Asegurarse de restaurar el ancho original en caso de error
          pdfContent.style.width = originalWidth;
        }
      }

      const lateWorkers = reportDetails.frequentlyLateWorkers || [];
      if (lateWorkers.length > 0) {
        doc.addPage();
        let finalY = 15;
        doc.setFontSize(14);
        doc.text(`Top ${lateWorkers.length} Trabajadores Frecuentemente Tardíos`, 14, finalY);
        finalY += 10;

        const workerTableBody = lateWorkers.map(worker => [
          worker.nombre,
          worker.tardias || 0,
          worker.puntuales,
          worker.tempranas,
          worker.totalRegistros,
          (worker.promedioMinutosAtraso || 0).toFixed(1) // Añadir promedio de atraso
        ]);

        autoTable(doc, {
          startY: finalY,
          head: [['Nombre', 'Tardías', 'Puntuales', 'Tempranas', 'Total Registros', 'Promedio Atraso (min)']],
          body: workerTableBody,
          theme: 'grid',
          headStyles: { fillColor: [231, 76, 60], textColor: 255, fontStyle: 'bold' },
        });
      }

      const earlyWorkers = reportDetails.frequentlyEarlyWorkers || [];
      if (earlyWorkers.length > 0) {
        doc.addPage();
        let finalY = 15;
        doc.setFontSize(14);
        doc.text(`Top ${earlyWorkers.length} Trabajadores Frecuentemente Tempranos`, 14, finalY);
        finalY += 10;

        const workerTableBody = earlyWorkers.map(worker => [
          worker.nombre,
          worker.tempranas || 0,
          worker.puntuales,
          worker.tardias,
          worker.totalRegistros,
          (worker.promedioMinutosTemprano || 0).toFixed(1) // Asumiendo que existe
        ]);

        autoTable(doc, {
          startY: finalY,
          head: [['Nombre', 'Tempranas', 'Puntuales', 'Tardías', 'Total Registros', 'Promedio Temprano (min)']],
          body: workerTableBody,
          theme: 'grid',
          headStyles: { fillColor: [0, 152, 69], textColor: 255, fontStyle: 'bold' }, // Verde
        });
      }

      // Sección de Conclusiones y Recomendaciones
      doc.addPage();
      doc.setFontSize(18);
      doc.text('Conclusiones y Recomendaciones', 14, 20);
      doc.setFontSize(12);
      doc.text(
        'Basado en el análisis de puntualidad, se pueden extraer las siguientes conclusiones y recomendaciones:\n\n' +
        '1. **Identificación de Patrones:** Observar los gráficos de distribución de atrasos y llegadas tempranas para identificar patrones horarios o días de la semana con mayor incidencia.\n' +
        '2. **Trabajadores Clave:** Prestar especial atención a los trabajadores en el "Top Trabajadores Frecuentemente Tardíos" y "Top Trabajadores Frecuentemente Tempranos" para entender sus comportamientos.\n' +
        '3. **Impacto en la Productividad:** Evaluar cómo los atrasos o llegadas tempranas afectan la productividad general del equipo o centro de costo.\n' +
        '4. **Acciones Correctivas/Incentivos:** Implementar programas de concientización, capacitación o incentivos para mejorar la puntualidad general.\n' +
        '5. **Revisión de Horarios:** Considerar si los horarios programados son realistas y se ajustan a las necesidades operativas y de los trabajadores.\n\n' +
        'Este informe es una herramienta para la toma de decisiones y la mejora continua de la gestión de la puntualidad.',
        14, 30, { maxWidth: 180, align: 'justify' }
      );

      // Añadir números de página
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(10);
        doc.text(`Página ${i} de ${pageCount}`, doc.internal.pageSize.getWidth() - 40, doc.internal.pageSize.getHeight() - 10);
      }

      doc.save('analisis_puntualidad.pdf');
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Error generating PDF. Please check the console for details.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <button
      onClick={generatePDF}
      className={`${className} ${isGenerating ? 'opacity-70 cursor-not-allowed' : ''}`}
      disabled={isGenerating}
    >
      {isGenerating ? (
        <>
          <FiLoader className="animate-spin" /> Generando PDF...
        </>
      ) : (
        <>
          <FiDownload /> Generar PDF
        </>
      )}
    </button>
  );
};

export default PdfGenerator;
