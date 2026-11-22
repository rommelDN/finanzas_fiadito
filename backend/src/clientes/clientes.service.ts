import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { EstadoActivo } from '@prisma/client';
import { PrismaService } from '../common/prisma.service';

export interface DatosCliente {
  dni: string;
  nombres: string;
  apellidos: string;
  direccion?: string;
  telefono?: string;
  limiteCredito: number;
  maxCuotas: number;
  aceptaPrivacidad: boolean;
  estado?: EstadoActivo;
}

@Injectable()
export class ClientesService {
  constructor(private readonly prisma: PrismaService) {}

  async listar(tiendaId: bigint, f: { estado?: EstadoActivo; q?: string }) {
    const q = f.q?.trim();
    return this.prisma.cliente.findMany({
      where: {
        tiendaId,
        ...(f.estado ? { estado: f.estado } : {}),
        ...(q ? { OR: [{ dni: { contains: q } }, { nombres: { contains: q } }, { apellidos: { contains: q } }] } : {}),
      },
      orderBy: [{ apellidos: 'asc' }, { nombres: 'asc' }],
    });
  }

  async obtener(tiendaId: bigint, id: bigint) {
    const c = await this.prisma.cliente.findFirst({ where: { id, tiendaId } });
    if (!c) throw new NotFoundException('Cliente no encontrado');
    return c;
  }

  async crear(tiendaId: bigint, d: DatosCliente) {
    if (!d.aceptaPrivacidad) {
      throw new BadRequestException('El cliente debe aceptar la política de privacidad (Ley 29733)');
    }
    if (await this.prisma.cliente.findUnique({ where: { tiendaId_dni: { tiendaId, dni: d.dni } } })) {
      throw new ConflictException('Ya existe un cliente con ese DNI en la tienda');
    }
    return this.prisma.cliente.create({ data: { ...d, tienda: { connect: { id: tiendaId } } } });
  }

  async actualizar(tiendaId: bigint, id: bigint, d: Partial<Omit<DatosCliente, 'dni'>>) {
    await this.obtener(tiendaId, id);
    return this.prisma.cliente.update({ where: { id }, data: d });
  }

  /** Baja lógica. No se permite si el cliente tiene cuotas pendientes de pago. */
  async baja(tiendaId: bigint, id: bigint) {
    const pendientes = await this.prisma.cuota.count({
      where: { estado: 'PENDIENTE', compra: { clienteId: id, tiendaId } },
    });
    if (pendientes > 0) {
      throw new ConflictException(`No se puede dar de baja: el cliente tiene ${pendientes} cuota(s) pendiente(s)`);
    }
    return this.actualizar(tiendaId, id, { estado: 'INACTIVO' });
  }
}
