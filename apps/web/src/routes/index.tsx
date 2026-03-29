import SidebarHeader from "@/components/Sidebar/SidebarHeader";
import { createFileRoute } from "@tanstack/react-router";

import SidebarItems from "@/components/Sidebar/SidebarItems";
import ChatInput from "@/components/Chat/ChatInput";

import ChatBubbleRight from "@/components/Chat/ChatBubbleRight";
import ChatBubbleLeft from "@/components/Chat/ChatBubbleLeft";
import ChatBubbleExample from "@/components/Chat/ChatBubbleExample";
import ChatBubbleMusicPlay from "@/components/Chat/ChatBubbleMusicPlay";
import ChatBubbleVideoPlay from "@/components/Chat/ChatBubbleVideoPlay";
import ChatBubbleMD from "@/components/Chat/ChatBubbleMD";
import { SearchField } from "@heroui/react";

export const Route = createFileRoute("/")({ component: App });

function App() {
  return (
    <main className="page-wrap p-0 m-0 overflow-hidden flex h-dvh bg-white">
      <div id="sidebar-wrapper" className="w-60 md:w-64">
        <div className="sidebar-content w-full px-5 py-5 flex flex-col items-center">
          <SidebarHeader />
          <div className="w-full h-4"></div>
          <SidebarItems />
        </div>
      </div>
      <div id="divider" className="w-px bg-gray-200 h-full"></div>
      <div
        id="external chat-history"
        className="w-60 md:w-64 h-full px-4 pt-18 pb-10 flex flex-row justify-center items-start"
      >
        <div className="w-full">
          <SearchField
            name="search"
            // className={"outline-none [scrollbar-width:none] focus:outline-none"}
          >
            <SearchField.Group
              className={
                "rounded-2xl border border-solid border-[#e9e9e9] gap-2 py-2  shadow-none"
              }
            >
              <SearchField.SearchIcon />
              <SearchField.Input
                className="w-full resize-none border-0 bg-transparent p-0 text-base outline-none [scrollbar-width:none] focus:outline-none"
                placeholder="Search..."
              />
              <SearchField.ClearButton />
            </SearchField.Group>
          </SearchField>
        </div>
      </div>
      <div id="divider" className="w-px bg-gray-200 h-full"></div>

      <div
        id="content-wrapper"
        className="flex h-full min-h-0 flex-1 flex-col items-center w-full px-5 max-w-150 md:max-w-250 justify-center py-10 m-auto gap-4"
      >
        <div
          id="chat-messages"
          className="w-full min-h-0 flex-1 overflow-y-auto flex flex-col gap-5"
        >
          <ChatBubbleRight
            text="Lorem ipsum dolor sit amet consectetur. Sed arcu donec id aliquam dolor sed amet faucibus etiam."
            time="19:01"
          />
          <ChatBubbleLeft time="19:12">
            <ChatBubbleExample />
          </ChatBubbleLeft>
          <ChatBubbleRight
            text="Find a soothing piece of music."
            time="20:01"
          />
          <ChatBubbleLeft time="20:10">
            <ChatBubbleMusicPlay />
          </ChatBubbleLeft>
          <ChatBubbleRight text="I want watch a movie." time="21:01" />
          <ChatBubbleLeft time="21:10">
            <ChatBubbleVideoPlay />
          </ChatBubbleLeft>
          <ChatBubbleRight text="I want watch a movie." time="06:31" />
          <ChatBubbleLeft time="06:35" copyable>
            <ChatBubbleMD
              markdown={`# Title

## H2

This is a **markdown** message. I'm your friend to help your life.

- item 1
- item 2

\`inline code\``}
            />
          </ChatBubbleLeft>
        </div>
        <ChatInput />
      </div>
    </main>
  );
}
