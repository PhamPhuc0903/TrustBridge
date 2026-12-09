import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength, IsBoolean } from 'class-validator';
export class RegisterDto {
 @ApiProperty() @IsEmail() email!:string;
 @ApiProperty() @IsString() @MinLength(2) @MaxLength(120) name!:string;
 @ApiProperty() @IsString() @MinLength(10) @MaxLength(72) password!:string;
 @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(128) invite_code?:string;
 @ApiProperty({enum:['STARTUP','INVESTOR']}) @IsIn(['STARTUP','INVESTOR']) role!:'STARTUP'|'INVESTOR';
}
export class ProfileDto {
 @ApiProperty() @IsString() @MinLength(2) @MaxLength(120) name!:string;
}
export class PasswordDto {
 @ApiProperty() @IsString() current_password!:string;
 @ApiProperty() @IsString() @MinLength(10) @MaxLength(72) new_password!:string;
}
export class TicketDto {
 @ApiProperty() @IsString() @MinLength(5) @MaxLength(180) subject!:string;
 @ApiProperty() @IsString() @MinLength(10) @MaxLength(5000) description!:string;
}
export class TicketDecisionDto {
 @ApiProperty({enum:['IN_PROGRESS','RESOLVED','CLOSED']}) @IsIn(['IN_PROGRESS','RESOLVED','CLOSED']) status!:'IN_PROGRESS'|'RESOLVED'|'CLOSED';
 @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(2000) note?:string;
}
export class HoldingsDto {
 @ApiProperty() @IsString() @MinLength(2) @MaxLength(120) company!:string;
 @ApiProperty() @IsString() @MinLength(2) @MaxLength(120) industry!:string;
}
export class VerificationDto {
 @ApiProperty() @IsBoolean() verified!:boolean;
}
