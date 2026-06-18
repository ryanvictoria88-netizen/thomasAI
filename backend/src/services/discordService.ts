import axios from 'axios';

// These should be in .env in a real scenario
const DISCORD_API_URL = 'https://discord.com/api/v10';
const DISCORD_BOT_TOKEN = process.env.DISCORD_BOT_TOKEN;
const DISCORD_GUILD_ID = process.env.DISCORD_GUILD_ID;

const ROLES = {
  BETA_PIONEER: 'Beta Pioneer',
  THOMAS_PLUS: 'Thomas Plus'
};

// Mock Role IDs for the environment
const ROLE_IDS: Record<string, string> = {
  'Beta Pioneer': process.env.DISCORD_ROLE_PIONEER || 'MOCK_PIONEER_ROLE_ID',
  'Thomas Plus': process.env.DISCORD_ROLE_PLUS || 'MOCK_PLUS_ROLE_ID'
};

export class DiscordService {
  /**
   * Assigns a role to a user in the Discord server
   */
  static async assignRole(discordUserId: string, roleName: keyof typeof ROLE_IDS): Promise<boolean> {
    const roleId = ROLE_IDS[roleName];
    
    if (!DISCORD_BOT_TOKEN || !DISCORD_GUILD_ID) {
      console.warn(`[DiscordService] Missing credentials. Mocking role assignment of '${roleName}' to user ${discordUserId}`);
      return true; 
    }

    try {
      await axios.put(
        `${DISCORD_API_URL}/guilds/${DISCORD_GUILD_ID}/members/${discordUserId}/roles/${roleId}`,
        {},
        {
          headers: {
            Authorization: `Bot ${DISCORD_BOT_TOKEN}`,
            'Content-Type': 'application/json'
          }
        }
      );
      console.log(`[DiscordService] Successfully assigned role ${roleName} to ${discordUserId}`);
      return true;
    } catch (error: any) {
      console.error(`[DiscordService] Failed to assign role: ${error.message}`);
      if (error.response) {
        console.error(`[DiscordService] Discord API response:`, error.response.data);
      }
      return false;
    }
  }

  /**
   * Generates a link token for the user to use in Discord
   */
  static generateLinkToken(): string {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  }
}
