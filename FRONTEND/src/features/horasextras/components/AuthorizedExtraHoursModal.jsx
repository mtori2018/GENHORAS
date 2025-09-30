import React, { useState } from 'react';
import { formatDecimalHoursToHHMM } from '../../../utils/timeFormatter';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell, TableFooter } from "@/components/ui/table";

export function AuthorizedExtraHoursModal({ isOpen, onClose, data, loading, error }) {
  const [searchTerm, setSearchTerm] = useState('');

  const handleSearchChange = (event) => {
    setSearchTerm(event.target.value);
  };

  const filteredData = data?.filter(worker => {
    const lowerCaseSearchTerm = searchTerm.toLowerCase();
    return (
      (worker.nombre ?? '').toLowerCase().includes(lowerCaseSearchTerm) ||
      (worker.rut ?? '').toLowerCase().includes(lowerCaseSearchTerm)
    );
  }) ?? [];

  const totalHours = filteredData.reduce((sum, worker) => sum + (worker.horasExtras || 0), 0);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[900px]">
        <DialogHeader>
          <DialogTitle>Trabajadores con Horas Extras Autorizadas</DialogTitle>
          <DialogDescription>
            Listado de trabajadores con horas extras autorizadas desde el mes anterior hasta el actual.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center mb-4">
          <input
            type="text"
            placeholder="Buscar por nombre o RUT..."
            className="flex-grow p-2 border border-gray-300 rounded-md"
            value={searchTerm}
            onChange={handleSearchChange}
          />
        </div>
        <div className="overflow-auto max-h-[60vh]">
          {loading ? (
            <p className="text-center text-gray-500">Cargando datos de trabajadores...</p>
          ) : error ? (
            <p className="text-center text-red-500">{error}</p>
          ) : (
            <Table className="min-w-max">
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>RUT</TableHead>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Horas Extras</TableHead>
                  <TableHead>Negocio</TableHead>
                  <TableHead>Unidad Productiva</TableHead>
                  <TableHead>Centro de Costo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredData.length > 0 ? (
                  filteredData.map((worker, index) => (
                    <TableRow key={index}>
                      <TableCell>{worker.nombre}</TableCell>
                      <TableCell>{worker.rut}</TableCell>
                      <TableCell>{worker.fecha}</TableCell>
                      <TableCell>{formatDecimalHoursToHHMM(worker.horasExtras)}</TableCell>
                      <TableCell>{worker.negocio || '-'}</TableCell>
                      <TableCell>{worker.unidadProductiva || '-'}</TableCell>
                      <TableCell>{worker.centroCosto || '-'}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-gray-500">
                      No hay trabajadores con horas extras autorizadas para mostrar.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={6} className="text-right font-bold">Total Horas Extras:</TableCell>
                  <TableCell className="font-bold">{formatDecimalHoursToHHMM(totalHours)}</TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}