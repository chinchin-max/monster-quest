const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true
  },
  displayName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 20
  },
  money: {
    type: Number,
    default: 1000
  },
  inventory: {
    type: Object,
    default: {
      pokeball: 6,
      greatball: 1,
      ultraball: 0,
      food_fire: 2,
      food_water: 2,
      food_grass: 2,
      food_electric: 1,
      food_rock: 1,
      evo_stone: 0
    }
  },
  pets: {
    type: Array,
    default: []
  },
  arenaWins: {
    type: Number,
    default: 0
  },
  posR: {
    type: Number,
    default: 49
  },
  posC: {
    type: Number,
    default: 49
  },
  shortMenuSpeak: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('User', userSchema);
