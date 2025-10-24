import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import {
  ChatMessage,
  ChatMessageDocument,
  Room,
  User,
} from 'src/infra/database/schemas';
import { Model, Types } from 'mongoose';
import { CreateMessageDto } from './dto/create-message.dto';
import { RoomService } from '../room/room.service';
import { ChatMessageDto } from './dto/chat-message.dto';

@Injectable()
export class ChatService {
  constructor(
    @InjectModel(ChatMessage.name)
    private readonly chatModel: Model<ChatMessageDocument>,
    @InjectModel(Room.name) private readonly roomModel: Model<Room>,
    @InjectModel(User.name) private readonly userModel: Model<User>,

    private readonly roomService: RoomService,
  ) {}

  async createMessage(createMessageDto: CreateMessageDto) {
    const { roomId, userId, content } = createMessageDto;

    const room = await this.roomService.getRoomById(roomId);

    if (!room) {
      throw new BadRequestException('Room not found');
    }

    /**
     * TODO: add user check
     */

    const message = new this.chatModel({
      room: new Types.ObjectId(roomId),
      user: new Types.ObjectId(userId),
      content,
    });

    const savedMessage = await message.save();

    const populatedMessage = await this.getMessageById(
      String(savedMessage._id),
    );

    return populatedMessage;
  }

  async getMessageById(messageId: string) {
    const message = await this.chatModel
      .findById(messageId)
      .select('-__v')
      .populate({
        path: 'user',
        select: '_id username avatarUrl',
        model: 'User',
      })
      .populate({ path: 'room', select: '_id name', model: 'Room' })
      .lean<ChatMessageDto>()
      .exec();

    if (!message) {
      throw new NotFoundException(`Message with id ${messageId} not found`);
    }

    return message;
  }

  async getMessages(roomId: string) {
    const messageHistory = await this.chatModel
      .find({ room: new Types.ObjectId(roomId) })
      .select('-__v')
      .sort({ createdAt: 1 })
      .populate({
        path: 'user',
        select: 'id username avatarUrl',
        model: 'User',
      })
      .populate({ path: 'room', select: 'id name', model: 'Room' })
      .lean()
      .exec();

    if (!messageHistory || messageHistory.length === 0) {
      throw new NotFoundException('Message history not found');
    }

    return messageHistory;
  }

  async isUserInRoom(userId: string, roomId: string) {
    const room = await this.roomService.getRoomById(roomId);

    if (!room) {
      throw new NotFoundException('Room not found');
    }

    return room.members.some(
      (memberId: Types.ObjectId) => memberId.toString() === userId,
    );
  }
}
