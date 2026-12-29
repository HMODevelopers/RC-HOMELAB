import { Entity, PrimaryGeneratedColumn, PrimaryColumn, Column } from 'typeorm';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true }) id!: number;
  @Column({ type: 'varchar', length: 100, unique: true }) username!: string;
  @Column({ name: 'password_hash', type: 'varchar', length: 255, select: false }) passwordHash!: string;
  @Column({ name: 'created_at', type: 'datetime', precision: 3 }) createdAt!: Date;
}
@Entity('sessions')
export class Session {
  @PrimaryColumn({ type: 'char', length: 64 }) id!: string;
  @Column({ name: 'user_id', type: 'int', unsigned: true }) userId!: number;
  @Column({ name: 'expires_at', type: 'datetime', precision: 3 }) expiresAt!: Date;
  @Column({ name: 'created_at', type: 'datetime', precision: 3 }) createdAt!: Date;
}
@Entity('login_attempts')
export class LoginAttempt {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true }) id!: string;
  @Column({ type: 'varchar', length: 100 }) username!: string;
  @Column({ type: 'boolean' }) success!: boolean;
  @Column({ name: 'created_at', type: 'datetime', precision: 3 }) createdAt!: Date;
}
@Entity('audit_events')
export class AuditEvent {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true }) id!: string;
  @Column({ name: 'user_id', type: 'int', unsigned: true, nullable: true }) userId!: number | null;
  @Column({ type: 'varchar', length: 100 }) event!: string;
  @Column({ name: 'created_at', type: 'datetime', precision: 3 }) createdAt!: Date;
}
@Entity('metric_sources')
export class MetricSource {
 @PrimaryColumn({type:'varchar',length:100}) id!:string;
 @Column({type:'varchar',length:255}) hostname!:string;
 @Column({type:'enum',enum:['real','synthetic']}) kind!:string;
 @Column({name:'last_received_at',type:'datetime',precision:3}) lastReceivedAt!:Date;
}
@Entity('metric_samples')
export class MetricSample {
 @PrimaryColumn({type:'char',length:36}) id!:string;
 @Column({name:'source_id',type:'varchar',length:100}) sourceId!:string;
 @Column({name:'observed_at',type:'datetime',precision:3}) observedAt!:Date;
 @Column({name:'received_at',type:'datetime',precision:3}) receivedAt!:Date;
 @Column({type:'enum',enum:['ok','error']}) status!:string;
 @Column({name:'error_message',type:'varchar',length:255,nullable:true}) errorMessage!:string|null;
 @Column({type:'double',nullable:true}) cpu!:number|null;
 @Column({name:'ram_used',type:'bigint',unsigned:true,nullable:true}) ramUsed!:string|null;
 @Column({name:'ram_total',type:'bigint',unsigned:true,nullable:true}) ramTotal!:string|null;
 @Column({name:'swap_used',type:'bigint',unsigned:true,nullable:true}) swapUsed!:string|null;
 @Column({name:'swap_total',type:'bigint',unsigned:true,nullable:true}) swapTotal!:string|null;
 @Column({type:'double',nullable:true}) load1!:number|null;
 @Column({type:'double',nullable:true}) load5!:number|null;
 @Column({type:'double',nullable:true}) load15!:number|null;
 @Column({type:'double',nullable:true}) uptime!:number|null;
}
@Entity('dashboard_preferences')
export class DashboardPreference {
 @PrimaryColumn({name:'user_id',type:'int',unsigned:true}) userId!:number;
 @Column({type:'text'}) widgets!:string;
}
@Entity('hardware_observations')
export class HardwareObservation {
 @PrimaryColumn({name:'sample_id',type:'char',length:36}) sampleId!:string;
 @Column({name:'source_id',type:'varchar',length:100}) sourceId!:string;
 @Column({name:'observed_at',type:'datetime',precision:3}) observedAt!:Date;
 @Column({type:'mediumtext'}) payload!:string;
}
@Entity('hardware_changes')
export class HardwareChange {
 @PrimaryColumn({name:'sample_id',type:'char',length:36}) sampleId!:string;
 @Column({name:'source_id',type:'varchar',length:100}) sourceId!:string;
 @Column({name:'observed_at',type:'datetime',precision:3}) observedAt!:Date;
 @Column({type:'text'}) changes!:string;
}
