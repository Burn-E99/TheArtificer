import { DiscordenoMessage, hasGuildPermissions } from '@discordeno';

import { failColor, infoColor1, successColor } from 'embeds/colors.ts';

import utils from 'utils/utils.ts';
import { chattyDb, ChattyObj } from 'db/common.ts';
import config from '../../config.example.ts';

interface ChattyScore {
  id: bigint;
  score: number;
}

export const chatty = async (message: DiscordenoMessage, args: string[]) => {
  // Alert users who DM the bot that this command is for guilds only
  if (message.guildId === 0n) {
    utils.sendOrInteract(message, 'chatty.ts:11', {
      embeds: [
        {
          color: failColor,
          title: 'Chatty commands are only available in guilds.',
        },
      ],
    });
    return;
  }

  const chattyArg = (args[0] || '').toLowerCase();

  switch (chattyArg) {
    case 'enable':
    case 'disable':
      if (await hasGuildPermissions(message.guildId, message.authorId, ['ADMINISTRATOR'])) {
        if (chattyArg === 'enable' && !chattyDb.has(message.guildId)) {
          chattyDb.set(message.guildId, new Map<bigint, ChattyObj>());
        } else if (chattyArg === 'disable' && chattyDb.has(message.guildId)) {
          chattyDb.delete(message.guildId);
        }

        utils.sendOrInteract(message, 'chatty.ts:34', {
          embeds: [
            {
              color: successColor,
              title: `Chatty successfully ${chattyArg}d for this guild.`,
            },
          ],
        });
      } else {
        utils.sendOrInteract(message, 'chatty.ts:43', {
          embeds: [
            {
              color: failColor,
              title: `Chatty can only be ${chattyArg}d by guild Owners or Admins.`,
            },
          ],
        });
      }
      break;
    case '':
      if (!chattyDb.has(message.guildId)) {
        utils.sendOrInteract(message, 'chatty.ts:56', {
          embeds: [
            {
              color: failColor,
              title: 'Chatty has not been enabled for this guild.',
              description: `Please ask an owner/admin to run \`${config.prefix}chatty enable\`.
              
For more information, check the \`${config.prefix}help\` library.`,
            },
          ],
        });
      } else {
        const chattyGuild = chattyDb.get(message.guildId);
        if (!chattyGuild) {
          utils.sendOrInteract(message, 'chatty.ts:70', {
            embeds: [
              {
                color: infoColor1,
                title: 'Top 10 chatty members:',
                description: `... No one has chatted since this was turned on ...`,
              },
            ],
          });
          return;
        }

        const chattyMembers = chattyGuild.entries().toArray();
        if (!chattyMembers.length) {
          utils.sendOrInteract(message, 'chatty.ts:84', {
            embeds: [
              {
                color: infoColor1,
                title: 'Top 10 chatty members:',
                description: `... No one has chatted since this was turned on ...`,
              },
            ],
          });
          return;
        }

        const chattyRanking: ChattyScore[] = [];
        chattyMembers.forEach((member) => {
          const [memberId, memberChattyObj] = member;
          chattyRanking.push({
            id: memberId,
            score: memberChattyObj.characters / memberChattyObj.words / memberChattyObj.messages,
          });
        });
        chattyRanking.sort((a, b) => {
          if (a.score < b.score) return 1;
          if (a.score > b.score) return -1;
          return 0;
        });
        chattyRanking.splice(10);

        utils.sendOrInteract(message, 'chatty.ts:55', {
          embeds: [
            {
              color: infoColor1,
              title: 'Top 10 chatty members:',
              description: chattyRanking.map((member, idx) => `${idx + 1}. <@${member.id}> - ${member.score.toFixed(2)}`).join('\n'),
            },
          ],
        });
      }
      break;
  }
};
