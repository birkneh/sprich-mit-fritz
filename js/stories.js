/*
 * The stories of "Fritz erzählt". One block per story, plain text, so a new story is easy to add:
 *
 *   # id | level | Titel | English title
 *   German sentence | English sentence            (the story itself; "~" at the start begins a new paragraph)
 *   ? Frage | question | right words | model answer | its English | number of the sentence that has the answer
 *   ! Frage an Fritz | question | Fritz's answer | its English
 *   + word as in the story | dictionary form | English          (new words: marked in the text, practised in the test)
 *   % Frage | right answer | wrong | wrong | English of the question         (test: choose)
 *   = Satz | r or f | English                                   (test: richtig oder falsch)
 *
 * "right words": any one of them (a/b/c) makes an answer right; words joined by + must all be there;
 * * means every answer is fine (a personal question).
 * After a change: python3 tools/make_story_audio.py records the new lines.
 */
const STORY_TEXT = `
# hund | A1 | Der Hund im Café | The dog in the café
Anna geht in ein Café. | Anna goes into a café.
Sie bestellt einen Kaffee und ein Stück Kuchen. | She orders a coffee and a piece of cake.
Unter dem Tisch sitzt ein kleiner Hund. | A small dog is sitting under the table.
Der Hund ist allein. | The dog is alone.
~„Wem gehört der Hund?“, fragt Anna. | "Whose dog is this?" asks Anna.
„Das weiß ich nicht“, sagt der Kellner. | "I don't know," says the waiter.
Anna steht auf und holt eine Zeitung. | Anna gets up and fetches a newspaper.
Dann kommt sie zurück. | Then she comes back.
Der Teller ist leer! | The plate is empty!
Der Hund schläft, und seine Nase ist weiß von Sahne. | The dog is asleep, and his nose is white with cream.
~Da kommt ein alter Mann in das Café. | Then an old man comes into the café.
„Da bist du ja, Bruno!“, ruft er. | "There you are, Bruno!" he calls.
Er sieht den Teller und lacht. | He sees the plate and laughs.
Dann kauft er Anna ein neues Stück Kuchen. | Then he buys Anna a new piece of cake.
? Was bestellt Anna im Café? | What does Anna order in the café? | kaffee/kuchen | Sie bestellt einen Kaffee und ein Stück Kuchen. | She orders a coffee and a piece of cake. | 2
? Wo sitzt der Hund? | Where is the dog sitting? | tisch | Der Hund sitzt unter dem Tisch. | The dog is sitting under the table. | 3
? Warum ist der Teller leer? | Why is the plate empty? | hund/bruno/gegessen/gefressen/isst/frisst | Der Hund hat den Kuchen gefressen. | The dog has eaten the cake. | 10
? Was kauft der alte Mann? | What does the old man buy? | kuchen/stück | Er kauft ein neues Stück Kuchen für Anna. | He buys a new piece of cake for Anna. | 14
? Magst du Hunde? | Do you like dogs? | * | Ja, ich mag Hunde sehr. | Yes, I like dogs a lot. | 0
! Wie heißt der Hund? | What is the dog's name? | Der Hund heißt Bruno. Er ist klein und sehr hungrig. | The dog's name is Bruno. He is small and very hungry.
! Ist Anna böse? | Is Anna angry? | Nein, Anna ist nicht böse. Sie findet Bruno süß. | No, Anna isn't angry. She thinks Bruno is cute.
! Wer ist der alte Mann? | Who is the old man? | Der alte Mann ist der Besitzer von Bruno. Er sucht seinen Hund. | The old man is Bruno's owner. He is looking for his dog.
! Warum holt Anna eine Zeitung? | Why does Anna fetch a newspaper? | Sie möchte im Café etwas lesen. | She wants to read something in the café.
+ bestellt | bestellen | to order
+ Kuchen | der Kuchen | cake
+ allein | allein | alone
+ Kellner | der Kellner | waiter
+ Zeitung | die Zeitung | newspaper
+ Teller | der Teller | plate
+ leer | leer | empty
+ Sahne | die Sahne | cream
% Was macht der Hund am Ende? | Er schläft. | Er spielt. | Er trinkt Kaffee. | What does the dog do at the end?
% Was holt Anna? | eine Zeitung | ein Glas Wasser | einen Hund | What does Anna fetch?
% Wer lacht? | der alte Mann | der Kellner | der Hund | Who laughs?
= Der Kellner kennt den Hund. | f | The waiter knows the dog.
= Die Nase von Bruno ist weiß. | r | Bruno's nose is white.

# koffer | A1 | Der falsche Koffer | The wrong suitcase
Paul ist am Flughafen in Hamburg. | Paul is at the airport in Hamburg.
Er nimmt seinen schwarzen Koffer und fährt nach Hause. | He takes his black suitcase and goes home.
Zu Hause öffnet er den Koffer. | At home he opens the suitcase.
Aber was ist das? | But what is this?
In dem Koffer sind zwanzig kleine Teddybären! | There are twenty little teddy bears in the suitcase!
~Paul findet auch eine Telefonnummer. | Paul also finds a phone number.
Er ruft an, und eine Frau antwortet. | He calls, and a woman answers.
„Mein Name ist Rosa“, sagt sie. „Ich habe Ihren Koffer.“ | "My name is Rosa," she says. "I have your suitcase."
„Und ich habe Ihre Bären“, sagt Paul. | "And I have your bears," says Paul.
~Am Abend treffen sie sich am Bahnhof. | In the evening they meet at the station.
Rosa ist Ärztin und arbeitet mit Kindern. | Rosa is a doctor and works with children.
Jedes Kind bekommt einen Bären. | Every child gets a bear.
Paul gibt ihr den Koffer. | Paul gives her the suitcase.
Rosa gibt ihm seinen Koffer und einen kleinen Bären. | Rosa gives him his suitcase and a little bear.
? Wo ist Paul am Anfang? | Where is Paul at the beginning? | flughafen/hamburg | Paul ist am Flughafen in Hamburg. | Paul is at the airport in Hamburg. | 1
? Was ist in dem Koffer? | What is in the suitcase? | bär/bären/teddybären/teddys/teddy | In dem Koffer sind zwanzig kleine Teddybären. | There are twenty little teddy bears in the suitcase. | 5
? Was ist Rosa von Beruf? | What is Rosa's job? | ärztin/arzt/doktor/doktorin/kinderärztin | Rosa ist Ärztin. | Rosa is a doctor. | 11
? Wo treffen sich Paul und Rosa? | Where do Paul and Rosa meet? | bahnhof | Sie treffen sich am Bahnhof. | They meet at the station. | 10
? Was ist in deinem Koffer, wenn du reist? | What is in your suitcase when you travel? | * | In meinem Koffer sind Kleidung, Schuhe und ein Buch. | There are clothes, shoes and a book in my suitcase. | 0
! Für wen sind die Bären? | Who are the bears for? | Die Bären sind für die kranken Kinder im Krankenhaus. | The bears are for the sick children in the hospital.
! Welche Farbe hat der Koffer? | What colour is the suitcase? | Der Koffer ist schwarz. Viele Koffer sind schwarz! | The suitcase is black. Many suitcases are black!
! Wie findet Paul Rosa? | How does Paul find Rosa? | Im Koffer ist eine Telefonnummer. Paul ruft einfach an. | There is a phone number in the suitcase. Paul simply calls.
! Warum bekommt Paul einen Bären? | Why does Paul get a bear? | Rosa möchte Danke sagen. | Rosa wants to say thank you.
+ Flughafen | der Flughafen | airport
+ Koffer | der Koffer | suitcase
+ öffnet | öffnen | to open
+ findet | finden | to find
+ Telefonnummer | die Telefonnummer | phone number
+ antwortet | antworten | to answer
+ Bahnhof | der Bahnhof | train station
+ Ärztin | die Ärztin | doctor (woman)
% Was ist in dem Koffer von Rosa? | kleine Bären | Kleidung | Bücher | What is in Rosa's suitcase?
% Mit wem arbeitet Rosa? | mit Kindern | mit Tieren | mit alten Menschen | Who does Rosa work with?
% Was bekommt Paul am Ende? | seinen Koffer und einen Bären | zwanzig Bären | ein Ticket | What does Paul get in the end?
= Paul öffnet den Koffer am Flughafen. | f | Paul opens the suitcase at the airport.
= Rosa hat den Koffer von Paul. | r | Rosa has Paul's suitcase.

# frueh | A1 | Allein im Büro | Alone in the office
Es ist acht Uhr, und Mia schläft noch. | It is eight o'clock, and Mia is still asleep.
Plötzlich sieht sie die Uhr. | Suddenly she sees the clock.
„Oh nein! Ich komme zu spät zur Arbeit!“ | "Oh no! I'm going to be late for work!"
Sie trinkt keinen Kaffee und isst kein Brot. | She drinks no coffee and eats no bread.
~Mia läuft schnell zum Bus. | Mia runs quickly to the bus.
Die Straße ist sehr ruhig. | The street is very quiet.
Im Bus sitzt nur ein Mann mit einer Angel. | On the bus there is only one man with a fishing rod.
Mia findet das komisch. | Mia finds that strange.
~Das Büro ist dunkel, und die Tür ist zu. | The office is dark, and the door is closed.
Mia ruft ihre Kollegin an. | Mia calls her colleague.
„Wo seid ihr alle?“, fragt sie. | "Where are you all?" she asks.
„Im Bett“, sagt die Kollegin. „Heute ist Sonntag!“ | "In bed," says the colleague. "Today is Sunday!"
Mia lacht, kauft frische Brötchen und geht wieder nach Hause. | Mia laughs, buys fresh rolls and goes back home.
? Wie spät ist es am Anfang? | What time is it at the beginning? | acht | Es ist acht Uhr. | It is eight o'clock. | 1
? Was trinkt Mia am Morgen? | What does Mia drink in the morning? | nichts/kein/keinen | Sie trinkt nichts. Sie hat keine Zeit. | She drinks nothing. She has no time. | 4
? Wen sieht Mia im Bus? | Who does Mia see on the bus? | mann/angel/angler | Sie sieht einen Mann mit einer Angel. | She sees a man with a fishing rod. | 7
? Warum ist das Büro zu? | Why is the office closed? | sonntag/wochenende | Das Büro ist zu, weil heute Sonntag ist. | The office is closed because today is Sunday. | 12
? Was machst du am Sonntag? | What do you do on Sundays? | * | Am Sonntag schlafe ich lange und frühstücke mit meiner Familie. | On Sundays I sleep in and have breakfast with my family. | 0
! Wohin fährt der Mann im Bus? | Where is the man on the bus going? | Er fährt zum See. Am Sonntag angelt er gern. | He is going to the lake. He likes to fish on Sundays.
! Ist die Kollegin böse? | Is the colleague angry? | Nein, sie ist nur sehr müde. Dann schläft sie weiter. | No, she is just very tired. Then she goes back to sleep.
! Was kauft Mia? | What does Mia buy? | Mia kauft frische Brötchen für das Frühstück. | Mia buys fresh rolls for breakfast.
! Wann muss Mia arbeiten? | When does Mia have to work? | Sie arbeitet von Montag bis Freitag. | She works from Monday to Friday.
+ plötzlich | plötzlich | suddenly
+ spät | spät | late
+ Arbeit | die Arbeit | work
+ schnell | schnell | fast
+ Straße | die Straße | street
+ ruhig | ruhig | quiet
+ dunkel | dunkel | dark
+ Kollegin | die Kollegin | colleague (woman)
% Wie fährt Mia zur Arbeit? | mit dem Bus | mit dem Auto | mit dem Fahrrad | How does Mia get to work?
% Wo ist die Kollegin? | im Bett | im Büro | im Bus | Where is the colleague?
% Was kauft Mia? | Brötchen | Kaffee | eine Uhr | What does Mia buy?
= Der Bus ist sehr voll. | f | The bus is very full.
= Die Tür vom Büro ist zu. | r | The office door is closed.

# suppe | A1 | Omas Suppe | Grandma's soup
Tim hat heute drei Gäste. | Tim has three guests today.
Er kocht die Suppe von seiner Oma. | He is cooking his grandma's soup.
Er braucht Kartoffeln, Karotten, Zwiebeln und Salz. | He needs potatoes, carrots, onions and salt.
Tim ist nervös und kocht sehr schnell. | Tim is nervous and cooks very fast.
~Um sieben Uhr kommen die Gäste. | The guests come at seven o'clock.
Alle sitzen am Tisch und haben Hunger. | Everyone is sitting at the table and is hungry.
Lisa isst einen Löffel Suppe und sagt nichts. | Lisa eats a spoonful of soup and says nothing.
Jonas trinkt schnell ein Glas Wasser. | Jonas quickly drinks a glass of water.
~Dann isst Tim auch einen Löffel. | Then Tim eats a spoonful too.
Die Suppe ist süß! | The soup is sweet!
„Das war kein Salz“, sagt er. „Das war Zucker!“ | "That wasn't salt," he says. "That was sugar!"
Alle lachen und bestellen Pizza. | Everyone laughs and orders pizza.
Später ruft Tim seine Oma an. | Later Tim calls his grandma.
Sie sagt: „Das habe ich auch schon gemacht!“ | She says: "I've done that before, too!"
? Was kocht Tim? | What is Tim cooking? | suppe | Tim kocht die Suppe von seiner Oma. | Tim is cooking his grandma's soup. | 2
? Wann kommen die Gäste? | When do the guests come? | sieben/neunzehn | Die Gäste kommen um sieben Uhr. | The guests come at seven o'clock. | 5
? Was ist das Problem mit der Suppe? | What is the problem with the soup? | süß/zucker | Die Suppe ist süß. Tim hat Zucker genommen. | The soup is sweet. Tim used sugar. | 10
? Was essen sie am Ende? | What do they eat in the end? | pizza | Am Ende essen sie Pizza. | In the end they eat pizza. | 12
? Was kochst du gern? | What do you like to cook? | * | Ich koche gern Reis mit Gemüse. | I like to cook rice with vegetables. | 0
! Was sagt die Oma? | What does the grandma say? | Oma lacht. Sie hat auch schon Zucker in die Suppe getan. | Grandma laughs. She has put sugar in the soup before, too.
! Warum ist Tim nervös? | Why is Tim nervous? | Er kocht zum ersten Mal für seine Freunde. | He is cooking for his friends for the first time.
! Was ist in der Suppe? | What is in the soup? | In der Suppe sind Kartoffeln, Karotten, Zwiebeln und leider viel Zucker. | There are potatoes, carrots, onions and unfortunately a lot of sugar in the soup.
! Schmeckt die Suppe gut? | Does the soup taste good? | Nein, sie schmeckt schrecklich! | No, it tastes terrible!
+ Gäste | der Gast | guest
+ kocht | kochen | to cook
+ braucht | brauchen | to need
+ Kartoffeln | die Kartoffel | potato
+ Zwiebeln | die Zwiebel | onion
+ Löffel | der Löffel | spoon
+ süß | süß | sweet
+ Zucker | der Zucker | sugar
% Wie viele Gäste hat Tim? | drei | zwei | sieben | How many guests does Tim have?
% Was trinkt Jonas? | Wasser | Suppe | Kaffee | What does Jonas drink?
% Wen ruft Tim später an? | seine Oma | seine Schwester | den Kellner | Who does Tim call later?
= Tim nimmt Zucker, kein Salz. | r | Tim uses sugar, not salt.
= Lisa sagt: „Die Suppe ist gut.“ | f | Lisa says: "The soup is good."

# schnee | A2 | Der Schlüssel im Schnee | The key in the snow
Gestern hat es den ganzen Tag geschneit. | Yesterday it snowed all day.
Am Abend ist Herr Klein nach Hause gekommen. | In the evening Mr Klein came home.
Vor der Tür hat er seinen Schlüssel gesucht. | In front of the door he looked for his key.
Aber die Tasche war leer, denn der Schlüssel lag irgendwo im Schnee. | But his pocket was empty, because the key was somewhere in the snow.
~Es war kalt und schon dunkel. | It was cold and already dark.
Da ist das Mädchen von nebenan aus dem Haus gekommen. | Then the girl from next door came out of the house.
„Was machen Sie da?“, hat sie gefragt. | "What are you doing there?" she asked.
Er hat ihr alles erzählt. | He told her everything.
~Das Mädchen hat ihren Schlitten und eine Lampe geholt. | The girl fetched her sledge and a lamp.
Zusammen haben sie eine Stunde lang gesucht, aber nichts gefunden. | Together they searched for an hour but found nothing.
Dann haben sie einen Schneemann gebaut, weil ihnen so kalt war. | Then they built a snowman because they were so cold.
Plötzlich hat etwas im Bauch von dem Schneemann geglänzt. | Suddenly something shone in the snowman's belly.
Es war der Schlüssel! | It was the key!
Herr Klein hat dem Mädchen einen heißen Kakao gekocht. | Mr Klein made the girl a hot cocoa.
? Wie war das Wetter gestern? | What was the weather like yesterday? | schnee/geschneit/schneit/kalt | Es hat den ganzen Tag geschneit. | It snowed all day. | 1
? Was hat Herr Klein verloren? | What did Mr Klein lose? | schlüssel | Er hat seinen Schlüssel verloren. | He lost his key. | 3
? Wer hat ihm geholfen? | Who helped him? | mädchen/nachbarin/kind/nebenan | Das Mädchen von nebenan hat ihm geholfen. | The girl from next door helped him. | 6
? Wo war der Schlüssel? | Where was the key? | schneemann/bauch | Der Schlüssel war im Bauch von dem Schneemann. | The key was in the snowman's belly. | 12
? Hast du auch schon einmal etwas verloren? Erzähl! | Have you ever lost something, too? Tell me! | * | Ja, ich habe einmal mein Handy im Bus verloren. | Yes, I once lost my phone on the bus. | 0
! Wie heißt das Mädchen? | What is the girl's name? | Sie heißt Emma und ist neun Jahre alt. | Her name is Emma and she is nine years old.
! Warum haben sie einen Schneemann gebaut? | Why did they build a snowman? | Ihnen war kalt, und beim Bauen wird man warm. | They were cold, and building warms you up.
! Was hat Herr Klein am Ende gemacht? | What did Mr Klein do in the end? | Er hat einen heißen Kakao für das Mädchen gekocht. | He made a hot cocoa for the girl.
! Wie lange haben sie gesucht? | How long did they search? | Sie haben eine Stunde lang gesucht. | They searched for an hour.
+ geschneit | schneien | to snow
+ Schlüssel | der Schlüssel | key
+ Tasche | die Tasche | bag, pocket
+ irgendwo | irgendwo | somewhere
+ erzählt | erzählen | to tell
+ Schlitten | der Schlitten | sledge
+ zusammen | zusammen | together
+ gebaut | bauen | to build
% Was hat das Mädchen geholt? | einen Schlitten und eine Lampe | einen Kakao | einen Schlüssel | What did the girl fetch?
% Warum haben sie einen Schneemann gebaut? | Ihnen war kalt. | Es war Sonntag. | Sie hatten Hunger. | Why did they build a snowman?
% Was hat das Mädchen am Ende bekommen? | einen heißen Kakao | einen neuen Schlitten | eine Lampe | What did the girl get in the end?
= Sie haben den Schlüssel sofort gefunden. | f | They found the key straight away.
= Es war schon dunkel. | r | It was already dark.

# trompete | A2 | Der Nachbar mit der Trompete | The neighbour with the trumpet
Frau Sommer wohnt seit zwanzig Jahren in einem ruhigen Haus. | Mrs Sommer has lived in a quiet building for twenty years.
Letzten Monat ist ein junger Mann über ihr eingezogen. | Last month a young man moved in above her.
Jeden Abend um acht spielt er Trompete, und er spielt schlecht. | Every evening at eight he plays the trumpet, and he plays badly.
~Am ersten Abend hat sie die Fenster zugemacht. | On the first evening she closed the windows.
Am zweiten Abend hat sie laut Radio gehört. | On the second evening she listened to loud radio.
Am dritten Abend ist sie nach oben gegangen. | On the third evening she went upstairs.
„Entschuldigung“, hat der Mann gesagt. „Ich übe für die Hochzeit von meiner Schwester.“ | "I'm sorry," said the man. "I'm practising for my sister's wedding."
~Frau Sommer hat kurz nachgedacht. | Mrs Sommer thought for a moment.
Früher war sie Musiklehrerin. | She used to be a music teacher.
„Sie atmen falsch“, hat sie gesagt. „Kommen Sie morgen zu mir!“ | "You're breathing wrong," she said. "Come to my place tomorrow!"
Von da an haben sie jeden Tag zusammen geübt. | From then on they practised together every day.
Auf der Hochzeit hat er wunderbar gespielt, und alle haben geklatscht. | At the wedding he played wonderfully, and everyone applauded.
Frau Sommer hat in der ersten Reihe gesessen und geweint. | Mrs Sommer sat in the front row and cried.
? Was macht der junge Mann jeden Abend? | What does the young man do every evening? | trompete/musik | Er spielt jeden Abend Trompete. | He plays the trumpet every evening. | 3
? Für welches Fest übt er? | What celebration is he practising for? | hochzeit | Er übt für die Hochzeit von seiner Schwester. | He is practising for his sister's wedding. | 7
? Was war Frau Sommer früher von Beruf? | What was Mrs Sommer's job in the past? | musiklehrerin/lehrerin | Sie war Musiklehrerin. | She was a music teacher. | 9
? Wie hat der Mann auf der Hochzeit gespielt? | How did the man play at the wedding? | wunderbar/gut/schön/toll/super | Er hat wunderbar gespielt. | He played wonderfully. | 12
? Spielst du ein Instrument, oder möchtest du eins lernen? | Do you play an instrument, or would you like to learn one? | * | Ich spiele kein Instrument, aber ich möchte Klavier lernen. | I don't play an instrument, but I'd like to learn the piano. | 0
! Warum hat Frau Sommer geweint? | Why did Mrs Sommer cry? | Sie war stolz und sehr glücklich. | She was proud and very happy.
! War Frau Sommer am Anfang böse? | Was Mrs Sommer angry at first? | Ja, ein bisschen. Die Musik war laut und nicht schön. | Yes, a little. The music was loud and not nice.
! Was hat der Mann falsch gemacht? | What did the man do wrong? | Er hat falsch geatmet. Beim Trompetespielen ist das Atmen sehr wichtig. | He was breathing wrong. When you play the trumpet, breathing is very important.
! Üben sie noch zusammen? | Do they still practise together? | Ja, jeden Dienstag. Und danach essen sie zusammen Kuchen. | Yes, every Tuesday. And afterwards they eat cake together.
+ ruhigen | ruhig | quiet
+ eingezogen | einziehen | to move in
+ schlecht | schlecht | bad
+ zugemacht | zumachen | to close
+ übe | üben | to practise
+ Hochzeit | die Hochzeit | wedding
+ atmen | atmen | to breathe
+ geweint | weinen | to cry
% Wann spielt der Mann Trompete? | jeden Abend | jeden Morgen | nur am Sonntag | When does the man play the trumpet?
% Was hat Frau Sommer am zweiten Abend gemacht? | Sie hat laut Radio gehört. | Sie hat die Polizei gerufen. | Sie hat getanzt. | What did Mrs Sommer do on the second evening?
% Wo hat Frau Sommer auf der Hochzeit gesessen? | in der ersten Reihe | in der letzten Reihe | zu Hause | Where did Mrs Sommer sit at the wedding?
= Der Mann wohnt unter Frau Sommer. | f | The man lives below Mrs Sommer.
= Sie haben jeden Tag zusammen geübt. | r | They practised together every day.

# bahn | A2 | Die letzte Bahn | The last train
Es war fast Mitternacht, und Leila stand allein auf dem Bahnsteig. | It was almost midnight, and Leila was standing alone on the platform.
Die letzte Bahn war gerade weg. | The last train had just gone.
Ihr Handy war aus, und ein Taxi war zu teuer. | Her phone was off, and a taxi was too expensive.
~Da hat sie Musik gehört. | Then she heard music.
Neben dem Kiosk hat ein alter Mann Gitarre gespielt. | Next to the kiosk an old man was playing the guitar.
„Haben Sie auch die Bahn verpasst?“, hat Leila gefragt. | "Did you miss the train, too?" asked Leila.
„Nein“, hat er gesagt. „Ich warte hier jeden Freitag auf Menschen, die sie verpassen.“ | "No," he said. "Every Friday I wait here for people who miss it."
~Er hatte warmen Tee und einen Stadtplan dabei. | He had warm tea and a city map with him.
Dann hat er Leila bis nach Hause begleitet. | Then he walked Leila all the way home.
Unterwegs hat er alte Lieder gesungen und ihr die schönsten Straßen gezeigt. | On the way he sang old songs and showed her the most beautiful streets.
„Warum machen Sie das?“, wollte Leila wissen. | "Why do you do this?" Leila wanted to know.
„Vor vierzig Jahren habe ich hier die letzte Bahn verpasst“, hat er geantwortet. | "Forty years ago I missed the last train here," he answered.
„Eine Frau hat mir geholfen. Heute ist sie meine Frau.“ | "A woman helped me. Today she is my wife."
? Warum steht Leila allein auf dem Bahnsteig? | Why is Leila standing alone on the platform? | verpasst/weg/bahn/zug | Sie hat die letzte Bahn verpasst. | She missed the last train. | 2
? Warum nimmt sie kein Taxi? | Why doesn't she take a taxi? | teuer/geld | Ein Taxi ist zu teuer. | A taxi is too expensive. | 3
? Was hat der alte Mann dabei? | What does the old man have with him? | tee/stadtplan/plan/gitarre | Er hat warmen Tee, einen Stadtplan und seine Gitarre dabei. | He has warm tea, a city map and his guitar with him. | 8
? Wen hat der Mann vor vierzig Jahren am Bahnhof getroffen? | Who did the man meet at the station forty years ago? | frau | Er hat dort seine Frau getroffen. | He met his wife there. | 13
? Wer hat dir einmal geholfen? Erzähl! | Who helped you once? Tell me! | * | Ein Kollege hat mir geholfen, als ich neu in der Stadt war. | A colleague helped me when I was new in the city. | 0
! Wie sind sie nach Hause gekommen? | How did they get home? | Sie sind zu Fuß gegangen, ungefähr eine Stunde. | They walked, for about an hour.
! Wann ist der Mann am Bahnhof? | When is the man at the station? | Er ist jeden Freitag in der Nacht dort. | He is there every Friday night.
! Hatte Leila Angst? | Was Leila scared? | Am Anfang ein bisschen. Aber der Mann war sehr freundlich. | A little at first. But the man was very kind.
! Hat Leila den Mann wieder getroffen? | Did Leila meet the man again? | Ja. Am nächsten Freitag hat sie Kuchen zum Bahnhof gebracht. | Yes. The next Friday she brought cake to the station.
+ Mitternacht | die Mitternacht | midnight
+ Bahnsteig | der Bahnsteig | platform
+ teuer | teuer | expensive
+ verpasst | verpassen | to miss (a train)
+ warte | warten | to wait
+ begleitet | begleiten | to accompany
+ Lieder | das Lied | song
+ geholfen | helfen | to help
% Wo hat der alte Mann Gitarre gespielt? | neben dem Kiosk | im Taxi | vor dem Café | Where did the old man play the guitar?
% Was war mit dem Handy von Leila? | Es war aus. | Es war neu. | Es war weg. | What was wrong with Leila's phone?
% Wer ist die Frau von damals heute? | seine Frau | seine Schwester | seine Chefin | Who is the woman from back then today?
= Der Mann hat heute die Bahn verpasst. | f | The man missed the train today.
= Er wartet jeden Freitag am Bahnhof. | r | He waits at the station every Friday.

# brief | B1 | Der Brief im alten Buch | The letter in the old book
Auf dem Flohmarkt kaufte Jonas ein altes Kochbuch, das nur zwei Euro kostete. | At the flea market Jonas bought an old cookbook that cost only two euros.
Als er es zu Hause öffnete, fiel ein Brief heraus. | When he opened it at home, a letter fell out.
Der Brief war aus dem Jahr 1989 und nie abgeschickt worden. | The letter was from 1989 and had never been sent.
~„Liebe Hanna“, stand dort, „es tut mir leid, dass wir gestritten haben. | "Dear Hanna," it said, "I am sorry that we argued.
Bitte ruf mich an, wenn du mir verzeihen kannst. Deine Schwester Ruth.“ | Please call me if you can forgive me. Your sister Ruth."
Jonas konnte in dieser Nacht nicht schlafen, weil er immer an die Schwestern denken musste. | Jonas couldn't sleep that night because he kept thinking of the sisters.
~Er suchte drei Wochen lang, bis er Hanna in einem kleinen Ort an der Ostsee fand. | He searched for three weeks until he found Hanna in a small town on the Baltic Sea.
Sie war inzwischen achtzig Jahre alt. | She was eighty years old by then.
Als sie den Brief las, wurde es im Zimmer ganz still. | When she read the letter, the room became completely silent.
„Ich dachte, sie wollte nie wieder mit mir sprechen“, sagte sie leise. | "I thought she never wanted to speak to me again," she said quietly.
~Noch am selben Abend rief sie Ruth an. | That very evening she called Ruth.
Zuerst weinten beide, dann lachten sie, und dann redeten sie bis Mitternacht. | First they both cried, then they laughed, and then they talked until midnight.
Das Kochbuch schenkte Jonas den Schwestern, aber ein Rezept durfte er behalten. | Jonas gave the cookbook to the sisters, but he was allowed to keep one recipe.
? Wo hat Jonas das Buch gekauft? | Where did Jonas buy the book? | flohmarkt/markt | Er hat das Buch auf dem Flohmarkt gekauft. | He bought the book at the flea market. | 1
? Was hat er in dem Buch gefunden? | What did he find in the book? | brief | Er hat einen alten Brief gefunden. | He found an old letter. | 2
? Warum hat Ruth den Brief geschrieben? | Why did Ruth write the letter? | gestritten/streit/leid/verzeihen/entschuldigen/entschuldigung | Sie wollte sich entschuldigen, weil die Schwestern gestritten hatten. | She wanted to apologise because the sisters had argued. | 4
? Was ist am Ende passiert? | What happened in the end? | angerufen/telefoniert/ruft/rief/geredet/gesprochen/geweint/gelacht/telefon/versöhnt | Hanna hat ihre Schwester angerufen, und sie haben bis Mitternacht geredet. | Hanna called her sister, and they talked until midnight. | 11
? Hättest du Hanna auch gesucht? Warum? | Would you have looked for Hanna, too? Why? | * | Ja, ich hätte sie gesucht, weil Familie sehr wichtig ist. | Yes, I would have looked for her, because family is very important. | 0
! Warum hat Ruth den Brief nicht abgeschickt? | Why didn't Ruth send the letter? | Sie hatte Angst, dass Hanna nicht antwortet. Also hat sie den Brief im Kochbuch versteckt. | She was afraid that Hanna wouldn't answer. So she hid the letter in the cookbook.
! Worüber haben die Schwestern gestritten? | What did the sisters argue about? | Über das Haus von ihren Eltern. Heute finden sie das beide dumm. | About their parents' house. Today they both think it was silly.
! Wie hat Jonas Hanna gefunden? | How did Jonas find Hanna? | Er hat viele Leute angerufen und in alten Telefonbüchern gesucht. | He called many people and searched in old phone books.
! Welches Rezept hat Jonas behalten? | Which recipe did Jonas keep? | Das Rezept für Apfelkuchen. Es ist das Lieblingsrezept von Ruth. | The recipe for apple cake. It is Ruth's favourite recipe.
+ Flohmarkt | der Flohmarkt | flea market
+ Brief | der Brief | letter
+ abgeschickt | abschicken | to send off
+ gestritten | streiten | to argue
+ verzeihen | verzeihen | to forgive
+ still | still | silent
+ leise | leise | quietly
+ behalten | behalten | to keep
% Wie viel hat das Kochbuch gekostet? | zwei Euro | zwanzig Euro | nichts | How much did the cookbook cost?
% Wo wohnt Hanna? | an der Ostsee | in Hamburg | in den Bergen | Where does Hanna live?
% Was durfte Jonas behalten? | ein Rezept | den Brief | das Kochbuch | What was Jonas allowed to keep?
= Ruth hat den Brief im Jahr 1989 abgeschickt. | f | Ruth sent the letter in 1989.
= Hanna hat ihre Schwester noch am selben Abend angerufen. | r | Hanna called her sister that same evening.

# dorf | B1 | Das Dorf ohne Internet | The village without internet
An einem Montag fiel im Dorf Tannbach plötzlich das Internet aus. | One Monday the internet suddenly went down in the village of Tannbach.
Zuerst ärgerten sich alle, denn niemand konnte arbeiten oder Filme sehen. | At first everyone was annoyed, because nobody could work or watch films.
Der Techniker sagte, dass die Reparatur eine Woche dauern würde. | The technician said that the repair would take a week.
~Am Dienstag stellte die Bäckerin einen langen Tisch vor ihren Laden. | On Tuesday the baker put a long table in front of her shop.
Am Mittwoch brachte jemand ein Schachspiel mit, und am Donnerstag kochten drei Familien zusammen. | On Wednesday somebody brought a chess set, and on Thursday three families cooked together.
Die Jugendlichen lernten von den Großeltern Karten spielen. | The teenagers learned to play cards from the grandparents.
Zwei Nachbarn, die seit Jahren nicht miteinander gesprochen hatten, reparierten gemeinsam einen Zaun. | Two neighbours who hadn't spoken to each other for years repaired a fence together.
~Nach einer Woche funktionierte das Internet wieder. | After a week the internet was working again.
Alle gingen in ihre Häuser, und der Tisch blieb leer. | Everyone went into their houses, and the table stayed empty.
Doch am nächsten Montag gab es wieder kein Internet. | But the next Monday there was no internet again.
Der Techniker kam und fand, dass jemand einfach den Stecker gezogen hatte. | The technician came and found that somebody had simply pulled the plug.
Die Bäckerin lächelte und stellte Kaffee auf den langen Tisch. | The baker smiled and put coffee on the long table.
? Welches Problem hatte das Dorf? | What problem did the village have? | internet | Das Dorf hatte kein Internet. | The village had no internet. | 1
? Wie lange sollte die Reparatur dauern? | How long was the repair supposed to take? | woche/sieben | Die Reparatur sollte eine Woche dauern. | The repair was supposed to take a week. | 3
? Was haben die Leute zusammen gemacht? Nenn ein Beispiel! | What did the people do together? Give an example! | gekocht/kochen/schach/karten/gegessen/zaun/repariert/kochten/gespielt/spielen | Sie haben zusammen gekocht und Karten gespielt. | They cooked together and played cards. | 5
? Wer hat wohl den Stecker gezogen? | Who do you think pulled the plug? | bäckerin/bäcker | Wahrscheinlich hat die Bäckerin den Stecker gezogen. | The baker probably pulled the plug. | 12
? Was würdest du eine Woche lang ohne Internet machen? | What would you do for a week without internet? | * | Ich würde viel lesen und mehr Zeit mit meiner Familie verbringen. | I would read a lot and spend more time with my family. | 0
! Warum hat die Bäckerin gelächelt? | Why did the baker smile? | Sie kennt das Geheimnis. Aber psst, ich habe nichts gesagt! | She knows the secret. But shh, I didn't say anything!
! Wie viele Menschen wohnen in Tannbach? | How many people live in Tannbach? | Nur ungefähr zweihundert Menschen und sehr viele Kühe. | Only about two hundred people and a great many cows.
! Sind die Nachbarn jetzt Freunde? | Are the neighbours friends now? | Ja, sie reden wieder miteinander. Der Zaun ist auch sehr schön geworden. | Yes, they talk to each other again. The fence turned out very nice, too.
! War der Techniker böse? | Was the technician angry? | Nein, er hat einen Kaffee getrunken und ist zwei Stunden geblieben. | No, he had a coffee and stayed for two hours.
+ niemand | niemand | nobody
+ Reparatur | die Reparatur | repair
+ dauern | dauern | to last, to take (time)
+ Laden | der Laden | shop
+ gemeinsam | gemeinsam | together
+ Zaun | der Zaun | fence
+ funktionierte | funktionieren | to work, to function
+ lächelte | lächeln | to smile
% Wohin hat die Bäckerin den Tisch gestellt? | vor ihren Laden | in die Kirche | in ihr Haus | Where did the baker put the table?
% Was haben die Jugendlichen gelernt? | Karten spielen | Brot backen | Auto fahren | What did the teenagers learn?
% Was hat der Techniker beim zweiten Mal gefunden? | Jemand hat den Stecker gezogen. | Das Internet war zu alt. | Der Tisch war kaputt. | What did the technician find the second time?
= Zuerst haben sich alle gefreut. | f | At first everyone was happy.
= Nach einer Woche war der Tisch wieder leer. | r | After a week the table was empty again.

# uhr | B1 | Die Uhrmacherin | The clockmaker
In einer engen Gasse in Freiburg lebte eine Uhrmacherin, deren Uhren berühmt waren. | In a narrow lane in Freiburg lived a clockmaker whose clocks were famous.
Eines Tages kam ein reicher Mann in ihr Geschäft. | One day a rich man came into her shop.
„Ich habe nie genug Zeit“, klagte er. „Bauen Sie mir eine Uhr, die langsamer geht!“ | "I never have enough time," he complained. "Build me a clock that runs more slowly!"
Die Uhrmacherin überlegte und bat ihn, in einem Monat wiederzukommen. | The clockmaker thought about it and asked him to come back in a month.
~Als er zurückkam, gab sie ihm eine schöne Uhr ohne Zeiger. | When he came back, she gave him a beautiful clock without hands.
„Die ist ja kaputt!“, rief der Mann. | "But it's broken!" cried the man.
„Probieren Sie sie einen Tag lang aus“, antwortete sie ruhig. | "Try it out for one day," she answered calmly.
~Am nächsten Tag schaute er oft auf die Uhr, aber sie zeigte ihm nichts. | The next day he often looked at the clock, but it showed him nothing.
Also frühstückte er, bis er satt war, und spielte mit seiner Tochter, bis sie müde wurde. | So he had breakfast until he was full, and played with his daughter until she got tired.
Am Abend merkte er, dass es der längste und schönste Tag seit Jahren gewesen war. | In the evening he realised that it had been the longest and most beautiful day in years.
~Er ging zurück und fragte, was die Uhr kostet. | He went back and asked what the clock cost.
„Nichts“, sagte die Uhrmacherin. „Sie haben schon genug bezahlt, als Sie nie Zeit hatten.“ | "Nothing," said the clockmaker. "You already paid enough when you never had time."
? Was wollte der reiche Mann haben? | What did the rich man want to have? | uhr/zeit/langsamer | Er wollte eine Uhr haben, die langsamer geht. | He wanted a clock that runs more slowly. | 3
? Was war an der Uhr besonders? | What was special about the clock? | zeiger/ohne | Die Uhr hatte keine Zeiger. | The clock had no hands. | 5
? Was hat der Mann an diesem Tag gemacht? | What did the man do that day? | gefrühstückt/frühstück/gespielt/tochter/frühstückte/spielte | Er hat lange gefrühstückt und mit seiner Tochter gespielt. | He had a long breakfast and played with his daughter. | 9
? Wie viel kostet die Uhr? | How much does the clock cost? | nichts/kostenlos/umsonst/gratis/null | Die Uhr kostet nichts. | The clock costs nothing. | 12
? Wann vergisst du die Zeit? | When do you lose track of time? | * | Ich vergesse die Zeit, wenn ich mit meinen Kindern spiele. | I lose track of time when I play with my children. | 0
! Was bedeutet die Geschichte? | What does the story mean? | Man bekommt nicht mehr Zeit. Man muss sich Zeit nehmen. | You don't get more time. You have to take time.
! Wie hat die Uhrmacherin die Uhr gebaut? | How did the clockmaker build the clock? | Sie hat eine normale Uhr genommen und nur die Zeiger entfernt. | She took a normal clock and only removed the hands.
! Hat der Mann sein Leben geändert? | Did the man change his life? | Ja, er arbeitet jetzt weniger. Jeden Sonntag trägt er die Uhr ohne Zeiger. | Yes, he works less now. Every Sunday he wears the clock without hands.
! Wo lebt die Uhrmacherin? | Where does the clockmaker live? | Sie lebt in Freiburg, in einer engen Gasse. | She lives in Freiburg, in a narrow lane.
+ engen | eng | narrow
+ berühmt | berühmt | famous
+ Geschäft | das Geschäft | shop
+ genug | genug | enough
+ langsamer | langsam | slow
+ Zeiger | der Zeiger | hand (of a clock)
+ kaputt | kaputt | broken
+ bezahlt | bezahlen | to pay
% Wann sollte der Mann wiederkommen? | in einem Monat | am nächsten Tag | in einem Jahr | When was the man supposed to come back?
% Mit wem hat der Mann gespielt? | mit seiner Tochter | mit seinem Hund | mit der Uhrmacherin | Who did the man play with?
% Wie war der Tag ohne Zeiger? | lang und schön | kurz und schlecht | sehr langweilig | What was the day without hands like?
= Am Anfang dachte der Mann, die Uhr ist kaputt. | r | At first the man thought the clock was broken.
= Der Mann hat viel Geld für die Uhr bezahlt. | f | The man paid a lot of money for the clock.
`;

/** What Fritz says between the questions (recorded, like the stories). */
const LINES = {
  start: ['Hallo! Reden wir über die Geschichte.', "Hi! Let's talk about the story."],
  right: [['Genau!', 'Exactly!'], ['Richtig, sehr gut!', 'Right, very good!'], ['Ja, das stimmt!', "Yes, that's right!"], ['Super, das hast du gut verstanden!', 'Great, you understood that well!']],
  open: [['Danke, das ist interessant!', "Thanks, that's interesting!"], ['Schön, danke fürs Erzählen!', 'Lovely, thanks for telling me!']],
  again: ['Nicht ganz. Hör noch einmal gut zu:', 'Not quite. Listen carefully once more:'],
  tell: ['Kein Problem. Man kann sagen:', 'No problem. You can say:'],
  noidea: ['Das weiß ich leider nicht. Frag mich etwas anderes!', "I'm afraid I don't know that. Ask me something else!"],
  yours: ['Hast du noch Fragen an mich?', 'Do you have any more questions for me?'],
  end: ['Das hast du toll gemacht! Bis zur nächsten Geschichte!', 'You did great! See you at the next story!'],
};

const STORIES = STORY_TEXT.trim().split(/\n(?=# )/).map(block => {
  const cut = l => l.split('|').map(x => x.trim());
  const [head, ...rows] = block.trim().split('\n');
  const [id, level, title, en] = cut(head.slice(1));
  const st = { id, level, title, en, s: [], q: [], ask: [], neu: [], mc: [], rf: [] };
  for (const r of rows) {
    if (r[0] === '?') { const [de, e, ok, a, aEn, at] = cut(r.slice(1)); st.q.push({ de, en: e, ok, a, aEn, at: +at }); }
    else if (r[0] === '!') { const [de, e, a, aEn] = cut(r.slice(1)); st.ask.push({ de, en: e, a, aEn }); }
    else if (r[0] === '+') { const [form, de, e] = cut(r.slice(1)); st.neu.push({ form, de, en: e }); }
    else if (r[0] === '%') { const [de, ok, x, y, e] = cut(r.slice(1)); st.mc.push({ de, ok, no: [x, y], en: e }); }
    else if (r[0] === '=') { const [de, v, e] = cut(r.slice(1)); st.rf.push({ de, ok: v === 'r', en: e }); }
    else { const p = r[0] === '~', [de, e] = cut(p ? r.slice(1) : r); st.s.push({ de, en: e, p }); }
  }
  return st;
});
if (typeof module !== 'undefined') module.exports = { STORIES, LINES };
