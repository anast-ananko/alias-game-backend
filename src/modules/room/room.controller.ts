import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

import { LobbyService } from './room.service';
import { Lobby } from './schemas/lobby.schema';
import { CreateLobbyDto } from './dto/create-room.dto';

@ApiTags('Lobby')
@Controller('lobby')
export class LobbyController {
  constructor(private readonly lobbyService: LobbyService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new lobby' })
  @ApiResponse({
    status: 201,
    description: 'Lobby created successfully',
    type: Lobby,
  })
  create(@Body() createLobbyDto: CreateLobbyDto) {
    return this.lobbyService.createLobby(createLobbyDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all active lobbies' })
  @ApiResponse({
    status: 200,
    description: 'List of all lobbies',
    type: [Lobby],
  })
  findAll() {
    return this.lobbyService.getAllLobbies();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get lobby details by ID' })
  @ApiResponse({ status: 200, description: 'Lobby details', type: Lobby })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.lobbyService.getLobbyById(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a lobby' })
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.lobbyService.deleteLobby(id);
  }
}
