import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Weather, WeatherSchema } from './schemas/weather.schema';
import { WeatherController } from './weather.controller';
import { WeatherService } from './weather.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: Weather.name,
        schema: WeatherSchema,
        collection: 'weathersCollection'
      }
    ])
  ],
  controllers: [WeatherController],
  providers: [WeatherService],
})
export class WeatherModule {}