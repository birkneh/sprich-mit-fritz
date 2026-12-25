/*
 * The stories of "Fritz erzählt". One block per story, plain text, so a new story is easy to add:
 *
 *   # id | level | Titel | English title | Sarah          (Sarah: made only of lines recorded in Lena's ElevenLabs voice)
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
# dasbinich | A0 | Das bin ich | This is me | Sarah
Hallo! | Hello!
Ich heiße Anna. | My name is Anna.
Ich bin dreißig Jahre alt. | I am thirty years old.
Ich komme aus England. | I come from England.
Ich wohne in Berlin. | I live in Berlin.
~Ich wohne in einer Wohnung. | I live in a flat.
Die Wohnung hat drei Zimmer. | The flat has three rooms.
Die Küche ist klein, aber gemütlich. | The kitchen is small but cosy.
~Ich habe einen Bruder. | I have a brother.
Ich esse gern Käse. | I like to eat cheese.
Ich höre gern Musik. | I like to listen to music.
Meine Lieblingsfarbe ist Blau. | My favourite colour is blue.
? Wie alt ist Anna? | How old is Anna? | dreißig | Anna ist dreißig Jahre alt. | Anna is thirty years old. | 3
? Wo wohnt Anna? | Where does Anna live? | berlin/wohnung | Anna wohnt in Berlin. | Anna lives in Berlin. | 5
? Was isst Anna gern? | What does Anna like to eat? | käse | Anna isst gern Käse. | Anna likes to eat cheese. | 10
? Wie heißt du? | What is your name? | * | Ich heiße Sam. Freut mich! | My name is Sam. Nice to meet you! | 0
! Wie viele Zimmer hat die Wohnung? | How many rooms does the flat have? | Sie hat drei Zimmer. | It has three rooms.
! Hat Anna Geschwister? | Does Anna have siblings? | Ja, sie hat einen Bruder. | Yes, she has a brother.
+ komme | kommen | to come
+ wohne | wohnen | to live
+ Zimmer | das Zimmer | room
+ Küche | die Küche | kitchen
+ Bruder | der Bruder | brother
+ Käse | der Käse | cheese
% Woher kommt Anna? | aus England | aus Kanada | aus Hamburg | Where does Anna come from?
% Wie ist die Küche? | klein | groß | blau | What is the kitchen like?
= Anna hat eine Schwester. | f | Anna has a sister.
= Anna hört gern Musik. | r | Anna likes to listen to music.

# hallo | A0 | Wie heißt du? | What is your name? | Sarah
Guten Tag! | Good day!
~Wie heißt du? | What is your name?
~Ich heiße Anna. | My name is Anna.
~Freut mich! Woher kommst du? | Nice to meet you! Where do you come from?
~Ich komme aus Kanada. | I come from Canada.
~Toll! Und wo wohnst du jetzt? | Great! And where do you live now?
~Ich wohne jetzt in München. | I live in Munich now.
~Sprichst du schon gut Deutsch? | Do you already speak German well?
~Ein bisschen. Ich lerne noch! | A little. I'm still learning!
~Das klingt schon super! Schön, dich kennenzulernen! | That already sounds great! Nice to meet you!
? Woher kommt Anna? | Where does Anna come from? | kanada | Anna kommt aus Kanada. | Anna comes from Canada. | 5
? Wo wohnt Anna jetzt? | Where does Anna live now? | münchen | Anna wohnt jetzt in München. | Anna lives in Munich now. | 7
? Was lernt Anna? | What is Anna learning? | deutsch | Anna lernt Deutsch. | Anna is learning German. | 8
? Woher kommst du? | Where do you come from? | * | Ich komme aus England. | I come from England. | 0
! Spricht Anna gut Deutsch? | Does Anna speak German well? | Ein bisschen. Sie lernt noch. | A little. She is still learning.
! Wo ist Anna? | Where is Anna? | Anna ist in München. | Anna is in Munich.
+ heißt | heißen | to be called
+ kommst | kommen | to come
+ wohnst | wohnen | to live
+ sprichst | sprechen | to speak
+ jetzt | jetzt | now
+ lerne | lernen | to learn
% Was sagt Anna? | Ich lerne noch! | Ich bin müde! | Ich wohne in Berlin! | What does Anna say?
% Wo wohnt Anna? | in München | in Köln | in Hamburg | Where does Anna live?
= Anna kommt aus Deutschland. | f | Anna comes from Germany.
= Anna spricht ein bisschen Deutsch. | r | Anna speaks a little German.

# oma | A0 | Das ist meine Oma | This is my grandma | Sarah
Schau mal, das ist meine Familie! Das ist meine Oma. | Look, this is my family! This is my grandma.
~Oh, schön! Wie heißt sie? | Oh, lovely! What is her name?
~Sie heißt Hilde. Und hast du Geschwister? | Her name is Hilde. And do you have brothers or sisters?
~Ja, ich habe eine Schwester. | Yes, I have a sister.
~Toll! Und wo wohnt deine Familie? | Great! And where does your family live?
~Meine Familie wohnt in Kanada. | My family lives in Canada.
~Schön! Familie ist wichtig. | Lovely! Family is important.
? Wie heißt die Oma? | What is the grandma's name? | hilde | Die Oma heißt Hilde. | The grandma's name is Hilde. | 3
? Wo wohnt die Familie? | Where does the family live? | kanada | Die Familie wohnt in Kanada. | The family lives in Canada. | 6
? Was ist wichtig? | What is important? | familie | Familie ist wichtig. | Family is important. | 7
? Hast du Geschwister? | Do you have brothers or sisters? | * | Ja, ich habe einen Bruder und eine Schwester. | Yes, I have a brother and a sister. | 0
! Wie alt ist die Oma? | How old is the grandma? | Die Oma ist achtzig Jahre alt. | The grandma is eighty years old.
! Wer ist Hilde? | Who is Hilde? | Hilde ist die Oma. | Hilde is the grandma.
+ Oma | die Oma | grandma
+ Familie | die Familie | family
+ Geschwister | die Geschwister | brothers and sisters
+ Schwester | die Schwester | sister
+ wohnt | wohnen | to live
+ wichtig | wichtig | important
% Wer ist Hilde? | die Oma | die Mutter | die Schwester | Who is Hilde?
% Was sagt die Frau über Familie? | Familie ist wichtig. | Familie ist laut. | Familie ist teuer. | What does the woman say about family?
= Die Familie wohnt in Berlin. | f | The family lives in Berlin.
= Die Oma heißt Hilde. | r | The grandma's name is Hilde.

# schluessel | A0 | Wo ist mein Schlüssel? | Where is my key? | Sarah
Oh nein! Wo ist mein Schlüssel? | Oh no! Where is my key?
~Vielleicht ist er in der Tasche? | Maybe it's in the bag?
~Hmm, nein. Ist das dein Schlüssel? Er ist rot. | Hmm, no. Is this your key? It is red.
~Nein, mein Schlüssel ist blau. | No, my key is blue.
~Ah, hier ist mein Schlüssel – in meinem Schuh! Danke! | Ah, here is my key, in my shoe! Thanks!
~Haha, bitte schön! | Haha, you're welcome!
~Ich bin manchmal so chaotisch! | I'm so chaotic sometimes!
? Was ist weg? | What is missing? | schlüssel | Der Schlüssel ist weg. | The key is missing. | 1
? Welche Farbe hat der Schlüssel? | What colour is the key? | blau | Der Schlüssel ist blau. | The key is blue. | 4
? Wo ist der Schlüssel? | Where is the key? | schuh | Der Schlüssel ist im Schuh. | The key is in the shoe. | 5
? Was ist in deiner Tasche? | What is in your bag? | * | In meiner Tasche sind ein Buch und mein Handy. | In my bag are a book and my phone. | 0
! Ist der rote Schlüssel richtig? | Is the red key right? | Nein, der richtige Schlüssel ist blau. | No, the right key is blue.
! Ist der Schlüssel in der Tasche? | Is the key in the bag? | Nein, er ist im Schuh. | No, it is in the shoe.
+ Schlüssel | der Schlüssel | key
+ Tasche | die Tasche | bag
+ rot | rot | red
+ blau | blau | blue
+ Schuh | der Schuh | shoe
+ vielleicht | vielleicht | maybe
% Wo ist der Schlüssel? | im Schuh | in der Tasche | auf dem Tisch | Where is the key?
% Wie ist der falsche Schlüssel? | rot | blau | groß | What is the wrong key like?
= Der Schlüssel ist in der Tasche. | f | The key is in the bag.
= Der richtige Schlüssel ist blau. | r | The right key is blue.

# broetchen | A0 | Vier Brötchen, bitte! | Four rolls, please! | Sarah
Guten Morgen! Was darf es sein? | Good morning! What would you like?
~Guten Morgen! Ich möchte vier Brötchen, bitte. | Good morning! I'd like four rolls, please.
~Gern. Sonst noch etwas? | Certainly. Anything else?
~Nein, danke. Das ist alles. | No, thanks. That's all.
~Das macht zwei Euro vierzig. Schönen Tag noch! | That's two euros forty. Have a nice day!
~Danke, Ihnen auch! Tschüss! | Thanks, you too! Bye!
~Tschüss und bis morgen! | Bye, see you tomorrow!
? Was kauft die Frau? | What does the woman buy? | brötchen | Sie kauft vier Brötchen. | She buys four rolls. | 2
? Wie viele Brötchen möchte sie? | How many rolls would she like? | vier | Sie möchte vier Brötchen. | She would like four rolls. | 2
? Was kosten die Brötchen? | How much are the rolls? | zwei/vierzig | Das macht zwei Euro vierzig. | That's two euros forty. | 5
? Was isst du gern zum Frühstück? | What do you like for breakfast? | * | Zum Frühstück esse ich Brot mit Käse. | For breakfast I eat bread with cheese. | 0
! Kommt die Frau morgen wieder? | Is the woman coming back tomorrow? | Ja, sie kommt jeden Morgen. | Yes, she comes every morning.
! Sind die Brötchen frisch? | Are the rolls fresh? | Ja, sie sind frisch und warm. | Yes, they are fresh and warm.
+ Morgen | der Morgen | morning
+ möchte | ich möchte | I would like
+ vier | vier | four
+ Brötchen | das Brötchen | bread roll
+ alles | alles | everything
+ Tschüss | Tschüss | bye
% Wann ist das? | am Morgen | am Abend | in der Nacht | When is this?
% Was sagt die Frau am Ende? | Tschüss! | Guten Morgen! | Gute Nacht! | What does the woman say at the end?
= Sie kauft auch Kuchen. | f | She buys cake, too.
= Die Brötchen kosten zwei Euro vierzig. | r | The rolls cost two euros forty.

# cafe | A0 | Einen Kaffee, bitte! | A coffee, please! | Sarah
Guten Tag! Was möchten Sie trinken? | Good day! What would you like to drink?
~Ich hätte gern einen Kaffee, bitte. | I'd like a coffee, please.
~Mit Milch und Zucker? | With milk and sugar?
~Mit Milch, aber ohne Zucker. | With milk, but without sugar.
~Gern. Möchten Sie auch etwas essen? | Certainly. Would you like something to eat, too?
~Ja, ein Stück Apfelkuchen, bitte. | Yes, a piece of apple cake, please.
~Sehr gut. Das macht sieben Euro fünfzig. | Very good. That's seven euros fifty.
~Hier, bitte. Stimmt so! | Here you are. Keep the change!
~Vielen Dank und einen schönen Tag noch! | Thank you very much, and have a nice day!
? Was trinkt der Gast? | What does the guest drink? | kaffee | Er trinkt einen Kaffee. | He drinks a coffee. | 2
? Möchte er Zucker? | Does he want sugar? | nein/ohne/kein/keinen | Nein, ohne Zucker, aber mit Milch. | No, without sugar, but with milk. | 4
? Was isst der Gast? | What does the guest eat? | apfelkuchen/kuchen | Er isst ein Stück Apfelkuchen. | He eats a piece of apple cake. | 6
? Trinkst du Kaffee mit Zucker? | Do you drink coffee with sugar? | * | Nein, ohne Zucker, aber mit Milch. | No, without sugar, but with milk. | 0
! Wie ist der Kuchen? | What is the cake like? | Der Kuchen ist sehr lecker. | The cake is very tasty.
! Was kostet alles zusammen? | How much is everything together? | Das macht sieben Euro fünfzig. | That's seven euros fifty.
+ trinken | trinken | to drink
+ Milch | die Milch | milk
+ Zucker | der Zucker | sugar
+ ohne | ohne | without
+ essen | essen | to eat
+ Stück | das Stück | piece
% Wie möchte er den Kaffee? | mit Milch | mit Zucker | ohne Milch | How does he want the coffee?
% Was kostet das? | sieben Euro fünfzig | drei Euro | zehn Euro | How much is it?
= Der Gast isst Pizza. | f | The guest eats pizza.
= Er trinkt den Kaffee mit Milch. | r | He drinks the coffee with milk.

# milch | A0 | Wo ist die Milch? | Where is the milk? | Sarah
Hallo! Suchen Sie etwas? | Hello! Are you looking for something?
~Ja, wo finde ich die Milch? | Yes, where do I find the milk?
~Die Milch ist dort hinten, neben dem Käse. | The milk is back there, next to the cheese.
~Danke! Und wo ist das Obst? | Thanks! And where is the fruit?
~Das Obst ist gleich hier vorne. Brauchen Sie sonst noch etwas? | The fruit is right here at the front. Do you need anything else?
~Nein, danke, das ist alles. | No, thanks, that's all.
~Brauchen Sie eine Tüte? | Do you need a bag?
~Nein, danke. Ich habe eine Tasche. | No, thanks. I have a bag.
~Prima, die Umwelt sagt danke! | Great, the environment says thank you!
? Was sucht die Frau zuerst? | What does the woman look for first? | milch | Sie sucht die Milch. | She is looking for the milk. | 2
? Wo ist die Milch? | Where is the milk? | hinten/käse | Die Milch ist dort hinten, neben dem Käse. | The milk is back there, next to the cheese. | 3
? Braucht sie eine Tüte? | Does she need a bag? | nein/nicht/keine | Nein, danke. Ich habe eine Tasche. | No, thanks. I have a bag. | 8
? Was kaufst du im Supermarkt? | What do you buy at the supermarket? | * | Ich kaufe Obst, Brot und Milch. | I buy fruit, bread and milk. | 0
! Wo ist das Obst? | Where is the fruit? | Das Obst ist vorne. | The fruit is at the front.
! Ist das Obst frisch? | Is the fruit fresh? | Das Obst ist sehr frisch. | The fruit is very fresh.
+ finde | finden | to find
+ Milch | die Milch | milk
+ hinten | hinten | at the back
+ Obst | das Obst | fruit
+ vorne | vorne | at the front
+ brauchen | brauchen | to need
% Wo ist das Obst? | vorne | hinten | neben dem Käse | Where is the fruit?
% Was hat die Frau? | eine Tasche | eine Tüte | einen Hund | What does the woman have?
= Die Milch ist neben dem Brot. | f | The milk is next to the bread.
= Die Frau braucht keine Tüte. | r | The woman doesn't need a bag.

# zeit | A0 | Hast du Zeit? | Do you have time? | Sarah
Hast du am Mittwoch Zeit? | Do you have time on Wednesday?
~Nein, leider nicht. Am Donnerstag habe ich Zeit. | No, unfortunately not. I have time on Thursday.
~Okay! Um wie viel Uhr? | Okay! At what time?
~Um drei Uhr? | At three o'clock?
~Perfekt. Wo treffen wir uns? | Perfect. Where shall we meet?
~Im Café am Marktplatz. | At the café on the market square.
~Super, dann bis Donnerstag! | Great, see you on Thursday then!
? Wann haben sie Zeit? | When do they have time? | donnerstag | Sie haben am Donnerstag Zeit. | They have time on Thursday. | 2
? Um wie viel Uhr treffen sie sich? | At what time are they meeting? | drei | Sie treffen sich um drei Uhr. | They are meeting at three o'clock. | 4
? Wo treffen sie sich? | Where are they meeting? | café/marktplatz | Im Café am Marktplatz. | At the café on the market square. | 6
? Welcher Tag ist heute? | What day is it today? | * | Heute ist Montag. | Today is Monday. | 0
! Was machen sie im Café? | What do they do at the café? | Sie trinken Kaffee und essen Kuchen. | They drink coffee and eat cake.
! Wo ist das Café? | Where is the café? | Das Café ist am Marktplatz. | The café is on the market square.
+ Zeit | die Zeit | time
+ Mittwoch | der Mittwoch | Wednesday
+ Donnerstag | der Donnerstag | Thursday
+ leider | leider | unfortunately
+ Uhr | die Uhr | clock; o'clock
+ treffen | treffen | to meet
% An welchem Tag treffen sie sich? | am Donnerstag | am Mittwoch | am Montag | On which day do they meet?
% Wo treffen sie sich? | im Café | im Kino | im Park | Where do they meet?
= Sie treffen sich um acht Uhr. | f | They are meeting at eight o'clock.
= Am Mittwoch hat sie keine Zeit. | r | On Wednesday she has no time.

# tag | A0 | Mein Tag | My day | Sarah
Ich stehe um sieben Uhr auf. | I get up at seven o'clock.
Zuerst trinke ich einen Kaffee, dann dusche ich. | First I drink a coffee, then I shower.
Zum Frühstück esse ich Brot mit Käse. | For breakfast I eat bread with cheese.
~Ich fahre mit dem Bus zur Arbeit. | I go to work by bus.
Mittags esse ich in der Kantine. | At noon I eat in the canteen.
~Am Abend koche ich und lese ein Buch. | In the evening I cook and read a book.
Ich gehe um elf Uhr ins Bett. | I go to bed at eleven o'clock.
Gute Nacht! | Good night!
? Wann beginnt der Tag? | When does the day begin? | sieben | Der Tag beginnt um sieben Uhr. | The day begins at seven o'clock. | 1
? Was gibt es zum Frühstück? | What is there for breakfast? | brot/käse | Es gibt Brot mit Käse. | There is bread with cheese. | 3
? Wie fährt die Frau zur Arbeit? | How does the woman get to work? | bus | Sie fährt mit dem Bus zur Arbeit. | She goes to work by bus. | 4
? Was machst du am Abend? | What do you do in the evening? | * | Am Abend koche ich und lese ein Buch. | In the evening I cook and read a book. | 0
! Wann geht sie ins Bett? | When does she go to bed? | Sie geht um elf Uhr ins Bett. | She goes to bed at eleven o'clock.
! Wo isst sie am Mittag? | Where does she eat at noon? | Sie isst in der Kantine. | She eats in the canteen.
+ zuerst | zuerst | first
+ Frühstück | das Frühstück | breakfast
+ fahre | fahren | to go, to travel
+ Arbeit | die Arbeit | work
+ Abend | der Abend | evening
+ lese | lesen | to read
% Was macht sie zuerst? | Sie trinkt Kaffee. | Sie duscht. | Sie liest. | What does she do first?
% Was macht sie am Abend? | Sie kocht und liest. | Sie arbeitet. | Sie tanzt. | What does she do in the evening?
= Sie geht um neun Uhr ins Bett. | f | She goes to bed at nine o'clock.
= Sie isst in der Kantine. | r | She eats in the canteen.

# picknick | A0 | Das Picknick | The picnic | Sarah
Ich möchte morgen ein Picknick machen. Wie wird das Wetter? | I'd like to have a picnic tomorrow. What will the weather be like?
~Ich glaube, morgen wird es sonnig. | I think it will be sunny tomorrow.
~Super! Und wie warm wird es? | Great! And how warm will it be?
~Ungefähr fünfundzwanzig Grad. | About twenty-five degrees.
~Perfekt fürs Picknick! Kommst du mit? | Perfect for the picnic! Are you coming, too?
~Ja, gerne! Ich bringe Obst mit. | Yes, gladly! I'll bring fruit.
~Toll! Ich bringe den Kuchen! | Great! I'll bring the cake!
? Wann ist das Picknick? | When is the picnic? | morgen | Das Picknick ist morgen. | The picnic is tomorrow. | 1
? Wie wird das Wetter? | What will the weather be like? | sonnig/warm/gut/schön | Es wird sonnig und warm. | It will be sunny and warm. | 2
? Was bringen sie mit? | What are they bringing? | obst/kuchen | Sie bringen Obst und Kuchen mit. | They are bringing fruit and cake. | 6
? Wie ist das Wetter heute bei dir? | What is the weather like where you are today? | * | Heute ist es sonnig und warm. | Today it is sunny and warm. | 0
! Wo ist das Picknick? | Where is the picnic? | Das Picknick ist im Park. | The picnic is in the park.
! Wie warm wird es? | How warm will it be? | Ungefähr fünfundzwanzig Grad. | About twenty-five degrees.
+ morgen | morgen | tomorrow
+ Wetter | das Wetter | weather
+ sonnig | sonnig | sunny
+ bringe | bringen | to bring
+ Obst | das Obst | fruit
+ Kuchen | der Kuchen | cake
% Wie warm wird es? | fünfundzwanzig Grad | fünf Grad | zehn Grad | How warm will it be?
% Was machen sie morgen? | ein Picknick | einen Deutschkurs | eine Reise | What are they doing tomorrow?
= Morgen regnet es. | f | Tomorrow it will rain.
= Eine Person bringt Kuchen mit. | r | One person is bringing cake.

# besuch | A1 | Die neue Küche | The new kitchen | Sarah
Wow, deine neue Wohnung! Wie viele Zimmer hat sie? | Wow, your new flat! How many rooms does it have?
~Sie hat drei Zimmer. | It has three rooms.
~Schön hell! Und wo ist die Küche? | Nice and bright! And where is the kitchen?
~Die Küche ist hier links. | The kitchen is here on the left.
~Sehr gemütlich! Ist die Miete teuer? | Very cosy! Is the rent expensive?
~Es geht. Sie ist nicht so teuer. | It's okay. It isn't so expensive.
~Glückwunsch zur neuen Wohnung! | Congratulations on the new flat!
? Wie viele Zimmer hat die Wohnung? | How many rooms does the flat have? | drei | Die Wohnung hat drei Zimmer. | The flat has three rooms. | 2
? Wo ist die Küche? | Where is the kitchen? | links | Die Küche ist links. | The kitchen is on the left. | 4
? Ist die Miete teuer? | Is the rent expensive? | nein/nicht/geht | Es geht. Sie ist nicht so teuer. | It's okay. It isn't so expensive. | 6
? Wie viele Zimmer hat deine Wohnung? | How many rooms does your flat have? | * | Meine Wohnung hat zwei Zimmer. | My flat has two rooms. | 0
! Ist die Wohnung dunkel? | Is the flat dark? | Nein, die Wohnung ist schön hell. | No, the flat is nice and bright.
! Hat die Wohnung einen Balkon? | Does the flat have a balcony? | Ja, sie hat einen kleinen Balkon. | Yes, it has a small balcony.
+ Wohnung | die Wohnung | flat
+ Zimmer | das Zimmer | room
+ hell | hell | bright
+ links | links | left
+ Miete | die Miete | rent
+ teuer | teuer | expensive
% Wie ist die Küche? | gemütlich | dunkel | teuer | What is the kitchen like?
% Was sagt die Freundin am Ende? | Glückwunsch! | Entschuldigung! | Gute Nacht! | What does the friend say at the end?
= Die Wohnung hat fünf Zimmer. | f | The flat has five rooms.
= Die Wohnung ist hell. | r | The flat is bright.

# weg | A1 | Der Weg zum Bahnhof | The way to the station | Sarah
Hallo! Kann ich Ihnen helfen? | Hello! Can I help you?
~Ja, bitte. Wo ist der Bahnhof? | Yes, please. Where is the station?
~Der Bahnhof? Gehen Sie geradeaus und dann an der Ampel links. | The station? Go straight on and then left at the traffic lights.
~Ist es weit von hier? | Is it far from here?
~Nein, nur fünf Minuten zu Fuß. | No, only five minutes on foot.
~Vielen Dank für Ihre Hilfe! | Thank you very much for your help!
~Gern geschehen! Gute Reise! | You're welcome! Have a good trip!
? Was sucht die Person? | What is the person looking for? | bahnhof | Sie sucht den Bahnhof. | She is looking for the station. | 2
? Wohin geht man an der Ampel? | Where do you go at the traffic lights? | links | An der Ampel geht man links. | At the traffic lights you go left. | 3
? Ist der Bahnhof weit? | Is the station far? | nein/nicht/fünf | Nein, nur fünf Minuten zu Fuß. | No, only five minutes on foot. | 5
? Wie kommst du von zu Hause zum Supermarkt? | How do you get from home to the supermarket? | * | Ich gehe geradeaus und dann links. | I go straight on and then left. | 0
! Wohin fährt die Person? | Where is the person going? | Sie fährt nach Hamburg. | She is going to Hamburg.
! Fährt ein Bus zum Bahnhof? | Does a bus go to the station? | Ja, aber zu Fuß geht es schneller. | Yes, but it is quicker on foot.
+ helfen | helfen | to help
+ geradeaus | geradeaus | straight on
+ Ampel | die Ampel | traffic lights
+ links | links | left
+ weit | weit | far
+ Hilfe | die Hilfe | help
% Wie lange geht man zu Fuß? | fünf Minuten | eine Stunde | zwanzig Minuten | How long does it take on foot?
% Wo geht man links? | an der Ampel | am Bahnhof | im Park | Where do you go left?
= Der Bahnhof ist sehr weit. | f | The station is very far.
= Die Person sagt danke. | r | The person says thank you.

# jacke | A1 | Größe M, bitte | Size M, please | Sarah
Guten Tag! Suchen Sie etwas Bestimmtes? | Good day! Are you looking for something in particular?
~Ja, ich suche eine Jacke. | Yes, I'm looking for a jacket.
~Welche Größe brauchen Sie? | What size do you need?
~Größe M, bitte. | Size M, please.
~Hier, bitte. Möchten Sie sie anprobieren? | Here you are. Would you like to try it on?
~Ja, gerne. Wo ist die Umkleidekabine? | Yes, please. Where is the fitting room?
~Die Jacke steht Ihnen sehr gut! Nehmen Sie sie? | The jacket suits you very well! Will you take it?
~Ja, ich nehme sie. Kann ich mit Karte zahlen? | Yes, I'll take it. Can I pay by card?
~Gute Wahl! Die Kasse ist dort drüben. | Good choice! The till is over there.
? Was sucht die Person? | What is the person looking for? | jacke | Sie sucht eine Jacke. | She is looking for a jacket. | 2
? Welche Größe braucht sie? | What size does she need? | m | Sie braucht Größe M. | She needs size M. | 4
? Wie zahlt sie? | How does she pay? | karte | Sie zahlt mit Karte. | She pays by card. | 8
? Was trägst du heute? | What are you wearing today? | * | Ich trage eine Jeans und ein blaues Hemd. | I'm wearing jeans and a blue shirt. | 0
! Welche Farbe hat die Jacke? | What colour is the jacket? | Die Jacke ist grün. | The jacket is green.
! Was kostet die Jacke? | How much is the jacket? | Die Jacke kostet fünfzig Euro. | The jacket costs fifty euros.
+ suche | suchen | to look for
+ Jacke | die Jacke | jacket
+ Größe | die Größe | size
+ anprobieren | anprobieren | to try on
+ zahlen | zahlen | to pay
+ Kasse | die Kasse | till, checkout
% Wie ist die Jacke? | Sie steht ihr gut. | Sie ist zu klein. | Sie ist kaputt. | What is the jacket like?
% Wo zahlt man? | an der Kasse | in der Umkleidekabine | an der Tür | Where do you pay?
= Sie kauft Schuhe. | f | She buys shoes.
= Sie nimmt die Jacke. | r | She takes the jacket.

# fahrkarte | A1 | Eine Fahrkarte nach Köln | A ticket to Cologne | Sarah
Guten Tag! Wohin möchten Sie fahren? | Good day! Where would you like to go?
~Eine Fahrkarte nach Köln, bitte. | A ticket to Cologne, please.
~Einfach oder hin und zurück? | One way or return?
~Hin und zurück, bitte. | Return, please.
~Das macht neunundvierzig Euro. Möchten Sie einen Sitzplatz reservieren? | That's forty-nine euros. Would you like to reserve a seat?
~Ja, gern. Am Fenster, bitte. | Yes, please. By the window, please.
~Kein Problem. Der Zug fährt um zehn Uhr fünfzehn von Gleis drei. | No problem. The train leaves at ten fifteen from platform three.
~Vielen Dank! Muss ich umsteigen? | Thank you very much! Do I have to change trains?
~Nein, der Zug fährt direkt. Gute Reise! | No, the train goes direct. Have a good trip!
? Wohin fährt die Person? | Where is the person going? | köln | Sie fährt nach Köln. | She is going to Cologne. | 2
? Was kostet die Fahrkarte? | How much is the ticket? | neunundvierzig/49 | Sie kostet neunundvierzig Euro. | It costs forty-nine euros. | 5
? Wo möchte sie sitzen? | Where would she like to sit? | fenster | Sie möchte am Fenster sitzen. | She would like to sit by the window. | 6
? Wohin möchtest du gern einmal reisen? | Where would you like to travel one day? | * | Ich möchte gern einmal nach Japan reisen. | I'd like to travel to Japan one day. | 0
! Wann fährt der Zug? | When does the train leave? | Der Zug fährt um zehn Uhr fünfzehn. | The train leaves at ten fifteen.
! Von welchem Gleis fährt der Zug? | From which platform does the train leave? | Der Zug fährt von Gleis drei. | The train leaves from platform three.
+ Fahrkarte | die Fahrkarte | ticket
+ zurück | hin und zurück | there and back, return
+ Fenster | das Fenster | window
+ Zug | der Zug | train
+ Gleis | das Gleis | platform, track
+ umsteigen | umsteigen | to change trains
% Von welchem Gleis fährt der Zug? | von Gleis drei | von Gleis zehn | von Gleis sieben | From which platform does the train leave?
% Muss sie umsteigen? | nein | ja | in Hamburg | Does she have to change trains?
= Sie fährt nur nach Köln, nicht zurück. | f | She only goes to Cologne, not back.
= Sie hat einen Platz am Fenster. | r | She has a seat by the window.

# kopfweh | A1 | Gute Besserung! | Get well soon! | Sarah
Guten Tag. Was fehlt Ihnen denn? | Good day. What's the matter?
~Ich habe Kopfschmerzen und mir ist schlecht. | I have a headache and I feel sick.
~Seit wann haben Sie diese Beschwerden? | How long have you had these symptoms?
~Seit drei Tagen. | For three days.
~Haben Sie auch Fieber? | Do you have a fever, too?
~Ja, ein bisschen. Gestern hatte ich 38 Grad. | Yes, a little. Yesterday I had 38 degrees.
~Ich verschreibe Ihnen ein Medikament. Nehmen Sie es zweimal täglich. | I'll prescribe you some medicine. Take it twice a day.
~Vielen Dank. Wie lange muss ich es nehmen? | Thank you. How long do I have to take it?
~Eine Woche lang. Gute Besserung! | For a week. Get well soon!
? Was tut weh? | What hurts? | kopf/kopfschmerzen | Der Kopf tut weh. | The head hurts. | 2
? Seit wann ist die Person krank? | Since when has the person been ill? | drei | Seit drei Tagen. | For three days. | 4
? Wie lange muss sie das Medikament nehmen? | How long does she have to take the medicine? | woche/sieben | Eine Woche lang. | For a week. | 9
? Gehst du oft zum Arzt? | Do you often go to the doctor? | * | Nein, nur wenn es nötig ist. | No, only when it is necessary. | 0
! Ist die Person sehr krank? | Is the person very ill? | Nein, sie braucht nur Ruhe und Tee. | No, she just needs rest and tea.
! Muss sie arbeiten? | Does she have to work? | Nein, sie bleibt zu Hause im Bett. | No, she stays at home in bed.
+ Kopfschmerzen | die Kopfschmerzen | headache
+ schlecht | schlecht | bad, sick
+ Fieber | das Fieber | fever
+ gestern | gestern | yesterday
+ Medikament | das Medikament | medicine
+ Woche | die Woche | week
% Hat die Person Fieber? | ja, ein bisschen | nein | nur am Montag | Does the person have a fever?
% Wie oft nimmt sie das Medikament? | zweimal täglich | einmal pro Woche | nie | How often does she take the medicine?
= Sie ist seit einem Jahr krank. | f | She has been ill for a year.
= Sie hat Kopfschmerzen. | r | She has a headache.

# wochenende | A2 | Mein Wochenende | My weekend | Sarah
Was hast du am Wochenende gemacht? | What did you do at the weekend?
~Ich habe Freunde getroffen und wir sind ins Kino gegangen. | I met friends and we went to the cinema.
~Interessant! Und wie war es? | Interesting! And how was it?
~Es war super! Es hat viel Spaß gemacht. | It was great! It was a lot of fun.
~Schön! Ich habe nur ferngesehen. Was machst du nächstes Wochenende? | Nice! I only watched TV. What are you doing next weekend?
~Nächstes Wochenende besuche ich meine Familie. | Next weekend I'm visiting my family.
~Klingt toll! Viel Spaß dabei! | Sounds great! Have fun!
? Wen hat sie getroffen? | Who did she meet? | freunde/freund | Sie hat Freunde getroffen. | She met friends. | 2
? Wohin sind sie gegangen? | Where did they go? | kino | Sie sind ins Kino gegangen. | They went to the cinema. | 2
? Was macht sie nächstes Wochenende? | What is she doing next weekend? | familie/besucht | Sie besucht ihre Familie. | She is visiting her family. | 6
? Was hast du am Wochenende gemacht? | What did you do at the weekend? | * | Gestern Abend habe ich gekocht und einen Film gesehen. | Yesterday evening I cooked and watched a film. | 0
! Welchen Film haben sie gesehen? | Which film did they watch? | Sie haben einen Krimi gesehen. | They watched a crime film.
! War der Film gut? | Was the film good? | Ja, er war sehr spannend. | Yes, it was very exciting.
+ Wochenende | das Wochenende | weekend
+ gemacht | machen | to do, to make
+ getroffen | treffen | to meet
+ Kino | das Kino | cinema
+ Spaß | der Spaß | fun
+ besuche | besuchen | to visit
% Wie war es im Kino? | Es hat viel Spaß gemacht. | Es war langweilig. | Es war zu laut. | What was it like at the cinema?
% Was hat die andere Person gemacht? | Sie hat ferngesehen. | Sie hat gekocht. | Sie hat gearbeitet. | What did the other person do?
= Sie war allein im Kino. | f | She was alone at the cinema.
= Nächstes Wochenende besucht sie ihre Familie. | r | Next weekend she is visiting her family.

# dasist | A0 | Das ist Anna | This is Anna
Hallo! | Hello!
Das ist Anna. | This is Anna.
Anna ist eine Frau. | Anna is a woman.
Sie kommt aus Berlin. | She comes from Berlin.
~Das ist Max. | This is Max.
Max ist klein. | Max is small.
Max kommt auch aus Berlin. | Max comes from Berlin, too.
Ist Max ein Mann? | Is Max a man?
Nein! Max ist ein Hund! | No! Max is a dog!
? Wer ist Anna? | Who is Anna? | frau | Anna ist eine Frau. | Anna is a woman. | 3
? Woher kommt Anna? | Where does Anna come from? | berlin | Anna kommt aus Berlin. | Anna comes from Berlin. | 4
? Wer ist Max? | Who is Max? | hund | Max ist ein Hund. | Max is a dog. | 9
? Und du? Wer bist du? | And you? Who are you? | * | Ich bin Thomas. | I am Thomas. | 0
! Ist Max groß? | Is Max big? | Nein, Max ist klein. | No, Max is small.
! Ist Anna nett? | Is Anna nice? | Ja, Anna ist sehr nett. | Yes, Anna is very nice.
+ Frau | die Frau | woman
+ kommt | kommen | to come
+ klein | klein | small
+ Mann | der Mann | man
+ Hund | der Hund | dog
+ auch | auch | also, too
% Wer kommt aus Berlin? | Anna und Max | nur Anna | nur Max | Who comes from Berlin?
% Was ist Max? | ein Hund | ein Mann | ein Kind | What is Max?
= Anna ist ein Mann. | f | Anna is a man.
= Max ist klein. | r | Max is small.

# familie | A0 | Meine Familie | My family
Ich bin Lukas. | I am Lukas.
Das ist meine Mutter. | This is my mother.
Sie heißt Maria. | Her name is Maria.
Das ist mein Vater. | This is my father.
Er heißt Peter. | His name is Peter.
~Das ist meine Schwester. | This is my sister.
Sie heißt Lina. | Her name is Lina.
Lina ist laut. | Lina is loud.
Lina ist sehr laut! | Lina is very loud!
Sie ist ein Baby. | She is a baby.
? Wie heißt die Mutter? | What is the mother's name? | maria | Sie heißt Maria. | Her name is Maria. | 3
? Wie heißt der Vater? | What is the father's name? | peter | Er heißt Peter. | His name is Peter. | 5
? Wer ist laut? | Who is loud? | lina/schwester/baby | Lina ist laut. | Lina is loud. | 8
? Wie heißt du? | What is your name? | * | Ich heiße Thomas. | My name is Thomas. | 0
! Wie alt ist Lina? | How old is Lina? | Lina ist ein Jahr alt. | Lina is one year old.
! Ist Lukas laut? | Is Lukas loud? | Nein, Lukas ist leise. | No, Lukas is quiet.
+ Mutter | die Mutter | mother
+ Vater | der Vater | father
+ Schwester | die Schwester | sister
+ heißt | heißen | to be called
+ laut | laut | loud
+ sehr | sehr | very
% Wer ist Peter? | der Vater | der Bruder | das Baby | Who is Peter?
% Wer ist ein Baby? | Lina | Lukas | Maria | Who is a baby?
= Die Schwester heißt Lina. | r | The sister's name is Lina.
= Lina ist leise. | f | Lina is quiet.

# katze | A0 | Wo ist die Katze? | Where is the cat?
Die Katze heißt Mimi. | The cat's name is Mimi.
Wo ist Mimi? | Where is Mimi?
Ist sie im Bett? | Is she in the bed?
Nein. | No.
~Ist sie unter dem Tisch? | Is she under the table?
Nein. | No.
Ist sie in der Küche? | Is she in the kitchen?
Nein. | No.
~Oh! Hier ist sie! | Oh! Here she is!
Mimi ist in meiner Tasche. | Mimi is in my bag.
? Wie heißt die Katze? | What is the cat's name? | mimi | Die Katze heißt Mimi. | The cat's name is Mimi. | 1
? Ist Mimi im Bett? | Is Mimi in the bed? | nein/nicht | Nein, sie ist nicht im Bett. | No, she is not in the bed. | 4
? Wo ist Mimi? | Where is Mimi? | tasche | Mimi ist in der Tasche. | Mimi is in the bag. | 10
? Hast du eine Katze? | Do you have a cat? | * | Nein, ich habe keine Katze. | No, I don't have a cat. | 0
! Ist die Katze groß? | Is the cat big? | Nein, sie ist klein. | No, she is small.
! Was macht Mimi? | What is Mimi doing? | Mimi schläft. | Mimi is sleeping.
+ Katze | die Katze | cat
+ Bett | das Bett | bed
+ Tisch | der Tisch | table
+ Küche | die Küche | kitchen
+ Tasche | die Tasche | bag
+ unter | unter | under
% Wo ist die Katze? | in der Tasche | im Bett | unter dem Tisch | Where is the cat?
% Wer ist Mimi? | eine Katze | ein Hund | eine Frau | Who is Mimi?
= Mimi ist in der Küche. | f | Mimi is in the kitchen.
= Mimi ist nicht im Bett. | r | Mimi is not in the bed.

# apfel | A0 | Drei Äpfel | Three apples
Ich habe drei Äpfel. | I have three apples.
Ein Apfel ist rot. | One apple is red.
Ein Apfel ist grün. | One apple is green.
Ein Apfel ist gelb. | One apple is yellow.
~Ich esse den roten Apfel. | I eat the red apple.
Mein Bruder isst den grünen Apfel. | My brother eats the green apple.
Jetzt habe ich einen Apfel. | Now I have one apple.
~Oh nein! Der Apfel ist weg! | Oh no! The apple is gone!
Ein Vogel isst den Apfel. | A bird is eating the apple.
? Was habe ich? | What do I have? | äpfel/apfel | Du hast drei Äpfel. | You have three apples. | 1
? Wer isst den grünen Apfel? | Who eats the green apple? | bruder | Der Bruder isst den grünen Apfel. | The brother eats the green apple. | 6
? Wer isst den gelben Apfel? | Who eats the yellow apple? | vogel | Der Vogel isst den gelben Apfel. | The bird eats the yellow apple. | 9
? Magst du Äpfel? | Do you like apples? | * | Ja, ich mag Äpfel. | Yes, I like apples. | 0
! Ist der Apfel gut? | Is the apple good? | Ja, der Apfel ist sehr gut. | Yes, the apple is very good.
! Welche Farbe hat der Vogel? | What colour is the bird? | Der Vogel ist blau. | The bird is blue.
+ Apfel | der Apfel | apple
+ rot | rot | red
+ grün | grün | green
+ gelb | gelb | yellow
+ Bruder | der Bruder | brother
+ Vogel | der Vogel | bird
% Wie viele Äpfel habe ich am Anfang? | drei | zwei | vier | How many apples do I have at the beginning?
% Welchen Apfel esse ich? | den roten Apfel | den gelben Apfel | den grünen Apfel | Which apple do I eat?
= Ein Apfel ist blau. | f | One apple is blue.
= Am Ende habe ich keinen Apfel. | r | In the end I have no apple.

# morgen | A0 | Guten Morgen, Ben! | Good morning, Ben!
Guten Morgen! | Good morning!
Es ist sieben Uhr. | It is seven o'clock.
Ben ist müde. | Ben is tired.
Er trinkt Kaffee. | He drinks coffee.
Er isst Brot mit Käse. | He eats bread with cheese.
~Ben ist noch müde. | Ben is still tired.
Er trinkt noch einen Kaffee. | He drinks another coffee.
Jetzt ist Ben nicht müde. | Now Ben is not tired.
~Es ist acht Uhr. | It is eight o'clock.
Oh nein! Der Bus ist weg! | Oh no! The bus is gone!
? Was trinkt Ben? | What does Ben drink? | kaffee | Ben trinkt Kaffee. | Ben drinks coffee. | 4
? Was isst Ben? | What does Ben eat? | brot/käse | Ben isst Brot mit Käse. | Ben eats bread with cheese. | 5
? Was ist weg? | What is gone? | bus | Der Bus ist weg. | The bus is gone. | 10
? Was trinkst du am Morgen? | What do you drink in the morning? | * | Ich trinke Tee. | I drink tea. | 0
! Wann kommt der Bus? | When does the bus come? | Der Bus kommt um acht Uhr. | The bus comes at eight o'clock.
! Ist Ben allein? | Is Ben alone? | Ja, Ben ist allein. | Yes, Ben is alone.
+ Morgen | der Morgen | morning
+ müde | müde | tired
+ trinkt | trinken | to drink
+ isst | essen | to eat
+ Brot | das Brot | bread
+ Käse | der Käse | cheese
% Wie ist Ben um sieben Uhr? | müde | laut | groß | How is Ben at seven o'clock?
% Was isst Ben mit dem Brot? | Käse | Suppe | Kuchen | What does Ben eat with the bread?
= Ben trinkt zwei Kaffee. | r | Ben drinks two coffees.
= Der Bus wartet. | f | The bus is waiting.

# wetter | A0 | Die Jacke und der Schirm | The jacket and the umbrella
Heute ist es kalt. | Today it is cold.
Es regnet. | It is raining.
Nina hat eine Jacke. | Nina has a jacket.
Sie hat auch einen Schirm. | She also has an umbrella.
Sie fährt mit dem Bus. | She goes by bus.
~Sie geht in den Park. | She goes to the park.
Jetzt scheint die Sonne. | Now the sun is shining.
Es ist warm! | It is warm!
~Hier ist die Jacke. | Here is the jacket.
Aber wo ist der Schirm? | But where is the umbrella?
Der Schirm ist im Bus! | The umbrella is on the bus!
? Wie ist das Wetter am Anfang? | What is the weather like at the beginning? | kalt/regnet/regen | Es ist kalt, und es regnet. | It is cold, and it is raining. | 1
? Wohin geht Nina? | Where does Nina go? | park | Nina geht in den Park. | Nina goes to the park. | 6
? Wo ist der Schirm? | Where is the umbrella? | bus | Der Schirm ist im Bus. | The umbrella is on the bus. | 11
? Wie ist das Wetter heute bei dir? | What is the weather like where you are today? | * | Heute ist es kalt. | Today it is cold. | 0
! Welche Farbe hat der Schirm? | What colour is the umbrella? | Der Schirm ist rot. | The umbrella is red.
! Ist Nina traurig? | Is Nina sad? | Nein, die Sonne scheint! | No, the sun is shining!
+ kalt | kalt | cold
+ regnet | regnen | to rain
+ Jacke | die Jacke | jacket
+ Schirm | der Schirm | umbrella
+ Sonne | die Sonne | sun
+ warm | warm | warm
% Was hat Nina am Anfang? | eine Jacke und einen Schirm | ein Buch | einen Hund | What does Nina have at the beginning?
% Wie ist es im Park? | warm | kalt | dunkel | What is it like in the park?
= Im Park regnet es. | f | It is raining in the park.
= Der Schirm ist weg. | r | The umbrella is gone.

# zimmer | A0 | Mein Zimmer | My room
Das ist mein Zimmer. | This is my room.
Es ist klein. | It is small.
Hier ist mein Bett. | Here is my bed.
Da ist mein Tisch. | There is my table.
Auf dem Tisch ist ein Buch. | On the table there is a book.
~Das Zimmer hat ein Fenster. | The room has a window.
Das Fenster ist groß. | The window is big.
Ich sehe das Meer! | I see the sea!
Mein Zimmer ist klein, aber schön. | My room is small but beautiful.
? Ist das Zimmer groß? | Is the room big? | nein/klein | Nein, das Zimmer ist klein. | No, the room is small. | 2
? Was ist auf dem Tisch? | What is on the table? | buch | Auf dem Tisch ist ein Buch. | On the table there is a book. | 5
? Was sehe ich? | What do I see? | meer | Du siehst das Meer. | You see the sea. | 8
? Wie ist dein Zimmer? | What is your room like? | * | Mein Zimmer ist groß und schön. | My room is big and beautiful. | 0
! Wo ist das Zimmer? | Where is the room? | Das Zimmer ist in einem Hotel. | The room is in a hotel.
! Wie ist das Buch? | What is the book like? | Das Buch ist sehr gut. | The book is very good.
+ Zimmer | das Zimmer | room
+ Buch | das Buch | book
+ Fenster | das Fenster | window
+ groß | groß | big
+ Meer | das Meer | sea
+ schön | schön | beautiful
% Was ist groß? | das Fenster | das Bett | das Buch | What is big?
% Was sehe ich durch das Fenster? | das Meer | den Park | die Straße | What do I see through the window?
= Das Zimmer hat drei Fenster. | f | The room has three windows.
= Das Zimmer ist klein und schön. | r | The room is small and beautiful.

# markt | A0 | Auf dem Markt | At the market
Frau Weber ist auf dem Markt. | Mrs Weber is at the market.
Sie kauft Tomaten. | She buys tomatoes.
Sie kauft Eier und Käse. | She buys eggs and cheese.
„Was kostet das?“, fragt sie. | "How much is that?" she asks.
„Zehn Euro, bitte.“ | "Ten euros, please."
~Frau Weber sucht das Geld. | Mrs Weber looks for the money.
Wo ist das Geld? | Where is the money?
Das Geld ist zu Hause! | The money is at home!
~Der Mann lacht. | The man laughs.
„Kein Problem“, sagt er. „Bis morgen!“ | "No problem," he says. "See you tomorrow!"
? Wo ist Frau Weber? | Where is Mrs Weber? | markt | Sie ist auf dem Markt. | She is at the market. | 1
? Was kostet das? | How much is it? | zehn | Das kostet zehn Euro. | It costs ten euros. | 5
? Wo ist das Geld? | Where is the money? | hause/haus | Das Geld ist zu Hause. | The money is at home. | 8
? Was kaufst du auf dem Markt? | What do you buy at the market? | * | Ich kaufe Obst und Brot. | I buy fruit and bread. | 0
! Ist der Mann nett? | Is the man nice? | Ja, er ist sehr nett. | Yes, he is very nice.
! Kommt Frau Weber morgen? | Is Mrs Weber coming tomorrow? | Ja, sie kommt morgen mit dem Geld. | Yes, she is coming tomorrow with the money.
+ Markt | der Markt | market
+ kauft | kaufen | to buy
+ Eier | das Ei | egg
+ kostet | kosten | to cost
+ sucht | suchen | to look for
+ Geld | das Geld | money
% Was kauft Frau Weber? | Tomaten, Eier und Käse | Brot und Kuchen | drei Äpfel | What does Mrs Weber buy?
% Was macht der Mann? | Er lacht. | Er schläft. | Er singt. | What does the man do?
= Frau Weber hat zehn Euro in der Tasche. | f | Mrs Weber has ten euros in her bag.
= Der Mann sagt: „Bis morgen!“ | r | The man says: "See you tomorrow!"

# blumen | A0 | Blumen am Montag | Flowers on Monday
Tom sitzt im Bus. | Tom is sitting on the bus.
Eine Frau sitzt neben Tom. | A woman is sitting next to Tom.
Sie ist alt. | She is old.
Sie hat viele Blumen. | She has many flowers.
~„Die Blumen sind schön“, sagt Tom. | "The flowers are beautiful," says Tom.
„Danke“, sagt die Frau. „Sie sind für meinen Mann.“ | "Thank you," says the woman. "They are for my husband."
„Hat er heute Geburtstag?“ | "Is it his birthday today?"
~„Nein“, sagt sie. „Heute ist Montag.“ | "No," she says. "Today is Monday."
„Ich kaufe jeden Montag Blumen.“ | "I buy flowers every Monday."
? Wo sitzt Tom? | Where is Tom sitting? | bus | Tom sitzt im Bus. | Tom is sitting on the bus. | 1
? Was hat die Frau? | What does the woman have? | blumen/blume | Die Frau hat viele Blumen. | The woman has many flowers. | 4
? Für wen sind die Blumen? | Who are the flowers for? | mann | Die Blumen sind für ihren Mann. | The flowers are for her husband. | 6
? Was machst du am Montag? | What do you do on Mondays? | * | Am Montag arbeite ich. | On Mondays I work. | 0
! Wie alt ist die Frau? | How old is the woman? | Sie ist siebzig Jahre alt. | She is seventy years old.
! Hat der Mann Geburtstag? | Is it the husband's birthday? | Nein, heute ist nur Montag. | No, today is just Monday.
+ sitzt | sitzen | to sit
+ neben | neben | next to
+ alt | alt | old
+ Blumen | die Blume | flower
+ Geburtstag | der Geburtstag | birthday
+ Montag | der Montag | Monday
% Wer sitzt neben Tom? | eine Frau | ein Kind | ein Hund | Who is sitting next to Tom?
% Wann kauft die Frau Blumen? | jeden Montag | jeden Tag | am Sonntag | When does the woman buy flowers?
= Die Blumen sind für Tom. | f | The flowers are for Tom.
= Heute ist Montag. | r | Today is Monday.

# geburtstag | A0 | Oma hat Geburtstag | It's Grandma's birthday
Heute hat Oma Geburtstag. | Today is Grandma's birthday.
Sie ist achtzig Jahre alt. | She is eighty years old.
Wir kaufen einen Kuchen. | We buy a cake.
Wir singen ein Lied. | We sing a song.
~Oma bekommt viele Geschenke. | Grandma gets many presents.
Ein Geschenk ist sehr groß. | One present is very big.
Was ist das? | What is it?
Es ist ein Fahrrad! | It is a bicycle!
~Oma lacht. | Grandma laughs.
Dann fährt sie schnell weg. | Then she rides away fast.
? Wer hat Geburtstag? | Whose birthday is it? | oma | Oma hat Geburtstag. | It's Grandma's birthday. | 1
? Wie alt ist Oma? | How old is Grandma? | achtzig | Sie ist achtzig Jahre alt. | She is eighty years old. | 2
? Was ist das große Geschenk? | What is the big present? | fahrrad/rad | Das große Geschenk ist ein Fahrrad. | The big present is a bicycle. | 8
? Wann hast du Geburtstag? | When is your birthday? | * | Ich habe im Mai Geburtstag. | My birthday is in May. | 0
! Welche Farbe hat das Fahrrad? | What colour is the bicycle? | Das Fahrrad ist blau. | The bicycle is blue.
! Wohin fährt Oma? | Where is Grandma going? | Oma fährt in den Park. | Grandma is going to the park.
+ singen | singen | to sing
+ Lied | das Lied | song
+ bekommt | bekommen | to get
+ Geschenk | das Geschenk | present
+ Fahrrad | das Fahrrad | bicycle
+ schnell | schnell | fast
% Was singen wir? | ein Lied | einen Kuchen | ein Geschenk | What do we sing?
% Was macht Oma am Ende? | Sie fährt weg. | Sie schläft. | Sie kocht. | What does Grandma do at the end?
= Oma ist acht Jahre alt. | f | Grandma is eight years old.
= Oma bekommt ein Fahrrad. | r | Grandma gets a bicycle.

# schuhe | A0 | Die neuen Schuhe | The new shoes
Leo kauft neue Schuhe. | Leo buys new shoes.
Die Schuhe sind rot. | The shoes are red.
Sie sind sehr schön. | They are very beautiful.
Aber sie sind zu klein. | But they are too small.
~Leo geht nach Hause. | Leo goes home.
Seine Füße tun weh. | His feet hurt.
Seine Schwester sieht die Schuhe. | His sister sees the shoes.
Sie passen! | They fit!
~Jetzt hat sie neue Schuhe. | Now she has new shoes.
Und Leo hat keine Schuhe. | And Leo has no shoes.
? Was kauft Leo? | What does Leo buy? | schuhe/schuh | Leo kauft neue Schuhe. | Leo buys new shoes. | 1
? Welche Farbe haben die Schuhe? | What colour are the shoes? | rot | Die Schuhe sind rot. | The shoes are red. | 2
? Wer hat jetzt die Schuhe? | Who has the shoes now? | schwester | Seine Schwester hat jetzt die Schuhe. | His sister has the shoes now. | 9
? Welche Farbe haben deine Schuhe? | What colour are your shoes? | * | Meine Schuhe sind schwarz. | My shoes are black. | 0
! Sind die Schuhe teuer? | Are the shoes expensive? | Ja, sie kosten hundert Euro. | Yes, they cost a hundred euros.
! Ist Leo traurig? | Is Leo sad? | Ein bisschen. Aber seine Schwester ist glücklich. | A little. But his sister is happy.
+ Schuhe | der Schuh | shoe
+ neue | neu | new
+ Füße | der Fuß | foot
+ weh | wehtun | to hurt
+ passen | passen | to fit
+ sieht | sehen | to see
% Was ist das Problem? | Die Schuhe sind zu klein. | Die Schuhe sind zu groß. | Die Schuhe sind alt. | What is the problem?
% Was tut weh? | die Füße | der Kopf | der Bauch | What hurts?
= Die Schuhe sind grün. | f | The shoes are green.
= Die Schuhe passen der Schwester. | r | The shoes fit the sister.

# schule | A0 | Mila in der Schule | Mila at school
Mila geht in die Schule. | Mila goes to school.
Sie ist sechs Jahre alt. | She is six years old.
Die Schule ist groß. | The school is big.
Mila ist allein. | Mila is alone.
Sie ist traurig. | She is sad.
~Ein Mädchen kommt. | A girl comes.
„Hallo, ich bin Ella“, sagt sie. | "Hello, I'm Ella," she says.
Ella hat zwei Bananen. | Ella has two bananas.
Sie gibt Mila eine Banane. | She gives Mila a banana.
~Jetzt hat Mila eine Freundin. | Now Mila has a friend.
? Wie alt ist Mila? | How old is Mila? | sechs | Mila ist sechs Jahre alt. | Mila is six years old. | 2
? Wie heißt das Mädchen? | What is the girl's name? | ella | Das Mädchen heißt Ella. | The girl's name is Ella. | 7
? Was gibt Ella Mila? | What does Ella give Mila? | banane/bananen | Ella gibt Mila eine Banane. | Ella gives Mila a banana. | 9
? Hast du einen guten Freund oder eine gute Freundin? | Do you have a good friend? | * | Ja, mein Freund heißt Daniel. | Yes, my friend's name is Daniel. | 0
! Ist Mila jetzt glücklich? | Is Mila happy now? | Ja, jetzt ist Mila glücklich. | Yes, now Mila is happy.
! Wie viele Kinder sind in der Schule? | How many children are at the school? | In der Schule sind hundert Kinder. | There are a hundred children at the school.
+ Schule | die Schule | school
+ traurig | traurig | sad
+ Mädchen | das Mädchen | girl
+ gibt | geben | to give
+ allein | allein | alone
+ Freundin | die Freundin | friend (girl)
% Wie ist die Schule? | groß | klein | laut | What is the school like?
% Wie viele Bananen hat Ella am Anfang? | zwei | eine | sechs | How many bananas does Ella have at first?
= Am Ende ist Mila allein. | f | In the end Mila is alone.
= Ella ist jetzt eine Freundin von Mila. | r | Ella is now a friend of Mila's.

# telefon | A0 | Wer ist da? | Who is there?
Das Telefon klingelt. | The phone rings.
„Hallo, hier ist Sara.“ | "Hello, this is Sara."
„Hallo Sara! Wie geht es dir?“ | "Hello Sara! How are you?"
„Gut, danke. Und dir?“ | "Fine, thanks. And you?"
„Auch gut. Was machst du heute?“ | "Fine, too. What are you doing today?"
~„Ich arbeite. Und du?“ | "I'm working. And you?"
„Ich koche Suppe für dich!“ | "I'm cooking soup for you!"
„Für mich? Wer bist du?“ | "For me? Who are you?"
~„Ich bin Karl.“ | "I'm Karl."
„Ich kenne keinen Karl!“, sagt Sara. | "I don't know any Karl!" says Sara.
„Oh. Magst du trotzdem Suppe?“ | "Oh. Would you still like soup?"
? Wer ist am Telefon? | Who is on the phone? | karl/sara | Karl ist am Telefon. | Karl is on the phone. | 9
? Was macht Sara heute? | What is Sara doing today? | arbeitet/arbeiten/arbeit/arbeite | Sara arbeitet heute. | Sara is working today. | 6
? Was kocht Karl? | What is Karl cooking? | suppe | Karl kocht Suppe. | Karl is cooking soup. | 7
? Und du? Wie geht es dir heute? | And you? How are you today? | * | Mir geht es gut, danke. | I'm fine, thank you. | 0
! Kennt Sara Karl? | Does Sara know Karl? | Nein, sie kennt Karl nicht. | No, she doesn't know Karl.
! Isst Sara die Suppe? | Does Sara eat the soup? | Ja! Die Suppe ist sehr gut. | Yes! The soup is very good.
+ klingelt | klingeln | to ring
+ heute | heute | today
+ arbeite | arbeiten | to work
+ koche | kochen | to cook
+ Suppe | die Suppe | soup
+ kenne | kennen | to know (a person)
% Wie geht es Sara? | gut | nicht gut | Sie ist müde. | How is Sara?
% Für wen kocht Karl? | für Sara | für Oma | für seinen Hund | Who is Karl cooking for?
= Sara kennt Karl gut. | f | Sara knows Karl well.
= Karl kocht heute. | r | Karl is cooking today.

# arzt | A0 | Beim Arzt | At the doctor's
Herr Braun ist beim Arzt. | Mr Braun is at the doctor's.
„Was tut weh?“, fragt der Arzt. | "What hurts?" asks the doctor.
„Mein Kopf tut weh.“ | "My head hurts."
~„Trinken Sie viel Wasser?“ | "Do you drink a lot of water?"
„Nein, ich trinke nur Kaffee.“ | "No, I only drink coffee."
„Schlafen Sie gut?“ | "Do you sleep well?"
„Nein, ich schlafe nicht.“ | "No, I don't sleep."
~„Warum nicht?“, fragt der Arzt. | "Why not?" asks the doctor.
„Ich trinke in der Nacht Kaffee!“ | "I drink coffee at night!"
? Wo ist Herr Braun? | Where is Mr Braun? | arzt | Herr Braun ist beim Arzt. | Mr Braun is at the doctor's. | 1
? Was tut weh? | What hurts? | kopf | Sein Kopf tut weh. | His head hurts. | 3
? Was trinkt Herr Braun? | What does Mr Braun drink? | kaffee | Er trinkt nur Kaffee. | He only drinks coffee. | 5
? Schläfst du gut? | Do you sleep well? | * | Ja, ich schlafe gut. | Yes, I sleep well. | 0
! Was sagt der Arzt? | What does the doctor say? | Der Arzt sagt: Trinken Sie Wasser! | The doctor says: Drink water!
! Wie viel Kaffee trinkt Herr Braun? | How much coffee does Mr Braun drink? | Er trinkt zehn Tassen am Tag. | He drinks ten cups a day.
+ Arzt | der Arzt | doctor
+ Kopf | der Kopf | head
+ Wasser | das Wasser | water
+ schlafe | schlafen | to sleep
+ warum | warum | why
+ Nacht | die Nacht | night
% Wer fragt: „Was tut weh?“ | der Arzt | Herr Braun | die Frau | Who asks: "What hurts?"
% Wann trinkt Herr Braun Kaffee? | in der Nacht | nur am Morgen | nie | When does Mr Braun drink coffee?
= Herr Braun schläft gut. | f | Mr Braun sleeps well.
= Herr Braun trinkt kein Wasser. | r | Mr Braun drinks no water.

# zug | A0 | Der Zug nach Köln | The train to Cologne
Paula ist am Bahnhof. | Paula is at the station.
Sie möchte nach Köln. | She wants to go to Cologne.
„Wann fährt der Zug?“, fragt sie. | "When does the train leave?" she asks.
„Um zehn Uhr“, sagt ein Mann. | "At ten o'clock," says a man.
~Der Zug kommt. | The train comes.
Paula trinkt Tee und liest ein Buch. | Paula drinks tea and reads a book.
Der Zug ist schnell. | The train is fast.
~Dann hört sie: „Willkommen in Hamburg!“ | Then she hears: "Welcome to Hamburg!"
Oh nein! Das ist der falsche Zug! | Oh no! This is the wrong train!
? Wo ist Paula am Anfang? | Where is Paula at the beginning? | bahnhof | Paula ist am Bahnhof. | Paula is at the station. | 1
? Wann fährt der Zug? | When does the train leave? | zehn | Der Zug fährt um zehn Uhr. | The train leaves at ten o'clock. | 4
? Wo ist Paula am Ende? | Where is Paula in the end? | hamburg | Paula ist in Hamburg. | Paula is in Hamburg. | 8
? Fährst du gern mit dem Zug? | Do you like travelling by train? | * | Ja, ich fahre gern mit dem Zug. | Yes, I like travelling by train. | 0
! Was macht Paula in Hamburg? | What does Paula do in Hamburg? | Sie isst Fisch. Dann fährt sie nach Köln. | She eats fish. Then she goes to Cologne.
! Wie ist das Buch? | What is the book like? | Das Buch ist sehr gut. Paula hört nichts! | The book is very good. Paula hears nothing!
+ Zug | der Zug | train
+ Bahnhof | der Bahnhof | train station
+ fährt | fahren | to go, to travel
+ liest | lesen | to read
+ hört | hören | to hear
+ falsche | falsch | wrong
% Wohin möchte Paula? | nach Köln | nach Hamburg | nach Berlin | Where does Paula want to go?
% Was trinkt Paula? | Tee | Kaffee | Wasser | What does Paula drink?
= Der Zug fährt nach Köln. | f | The train goes to Cologne.
= Paula liest ein Buch. | r | Paula reads a book.

# nacht | A0 | Gute Nacht, Papa! | Good night, Dad!
Es ist neun Uhr. | It is nine o'clock.
Das Kind ist im Bett. | The child is in bed.
„Papa, ich möchte Wasser.“ | "Dad, I'd like some water."
Papa bringt Wasser. | Dad brings water.
~„Papa, ich möchte ein Buch.“ | "Dad, I'd like a book."
Papa liest ein Buch. | Dad reads a book.
„Papa, ich möchte noch ein Buch!“ | "Dad, I'd like another book!"
~Papa sagt nichts. | Dad says nothing.
Das Kind sieht Papa an. | The child looks at Dad.
Papa schläft! | Dad is asleep!
„Gute Nacht, Papa“, sagt das Kind. | "Good night, Dad," says the child.
? Wo ist das Kind? | Where is the child? | bett | Das Kind ist im Bett. | The child is in bed. | 2
? Was bringt Papa? | What does Dad bring? | wasser | Papa bringt Wasser. | Dad brings water. | 4
? Wer schläft am Ende? | Who is asleep in the end? | papa/vater | Papa schläft. | Dad is asleep. | 10
? Wann gehst du ins Bett? | When do you go to bed? | * | Ich gehe um elf Uhr ins Bett. | I go to bed at eleven o'clock. | 0
! Wie alt ist das Kind? | How old is the child? | Das Kind ist vier Jahre alt. | The child is four years old.
! Schläft das Kind auch? | Is the child asleep, too? | Ja, jetzt schläft das Kind auch. | Yes, now the child is asleep, too.
+ Kind | das Kind | child
+ möchte | ich möchte | I would like
+ bringt | bringen | to bring
+ nichts | nichts | nothing
+ schläft | schlafen | to sleep
+ Nacht | die Nacht | night
% Was möchte das Kind zuerst? | Wasser | ein Buch | Suppe | What does the child want first?
% Was macht Papa mit dem Buch? | Er liest. | Er schreibt. | Er isst es. | What does Dad do with the book?
= Es ist acht Uhr. | f | It is eight o'clock.
= Papa ist müde. | r | Dad is tired.

# fahrrad | A1 | Das rote Fahrrad | The red bicycle
Jan hat ein rotes Fahrrad. | Jan has a red bicycle.
Er fährt jeden Tag mit dem Fahrrad zur Arbeit. | He rides his bicycle to work every day.
Heute ist das Fahrrad nicht da. | Today the bicycle is not there.
Jan sucht es im Garten und auf der Straße. | Jan looks for it in the garden and on the street.
~Er ist traurig und geht zu Fuß. | He is sad and goes on foot.
Vor der Bäckerei steht ein rotes Fahrrad. | A red bicycle is standing in front of the bakery.
„Das ist mein Fahrrad!“, ruft Jan. | "That's my bicycle!" calls Jan.
~Da kommt sein Nachbar aus der Bäckerei. | Then his neighbour comes out of the bakery.
„Guten Morgen, Jan! Gestern warst du hier. | "Good morning, Jan! You were here yesterday.
Du bist zu Fuß nach Hause gegangen!“ | You went home on foot!"
Jan wird rot und kauft zwei Brötchen. | Jan goes red and buys two bread rolls.
? Welche Farbe hat das Fahrrad? | What colour is the bicycle? | rot | Das Fahrrad ist rot. | The bicycle is red. | 1
? Wo sucht Jan das Fahrrad? | Where does Jan look for the bicycle? | garten/straße | Er sucht es im Garten und auf der Straße. | He looks for it in the garden and on the street. | 4
? Wo steht das Fahrrad? | Where is the bicycle? | bäckerei | Es steht vor der Bäckerei. | It is in front of the bakery. | 6
? Wer kommt aus der Bäckerei? | Who comes out of the bakery? | nachbar | Der Nachbar kommt aus der Bäckerei. | The neighbour comes out of the bakery. | 8
? Wie fährst du zur Arbeit? | How do you get to work? | * | Ich fahre mit der Bahn zur Arbeit. | I go to work by train. | 0
! Warum wird Jan rot? | Why does Jan go red? | Er hat sein Fahrrad vergessen. Das ist ihm peinlich. | He forgot his bicycle. That is embarrassing for him.
! Für wen ist das zweite Brötchen? | Who is the second roll for? | Das zweite Brötchen ist für den Nachbarn. | The second roll is for the neighbour.
! Ist das Fahrrad kaputt? | Is the bicycle broken? | Nein, das Fahrrad ist nicht kaputt. | No, the bicycle isn't broken.
+ Garten | der Garten | garden
+ Straße | die Straße | street
+ traurig | traurig | sad
+ Bäckerei | die Bäckerei | bakery
+ steht | stehen | to stand
+ Nachbar | der Nachbar | neighbour
+ gestern | gestern | yesterday
+ Brötchen | das Brötchen | bread roll
% Wie geht Jan heute? | zu Fuß | mit dem Bus | mit dem Auto | How does Jan go today?
% Wann war Jan in der Bäckerei? | gestern | am Montag | nie | When was Jan at the bakery?
% Was kauft Jan? | zwei Brötchen | ein Fahrrad | einen Kaffee | What does Jan buy?
= Der Nachbar hat das Fahrrad gestohlen. | f | The neighbour stole the bicycle.
= Jan hat das Fahrrad vergessen. | r | Jan forgot the bicycle.

# restaurant | A1 | Alles falsch! | Everything wrong!
Eva und Felix gehen ins Restaurant. | Eva and Felix go to the restaurant.
Sie haben großen Hunger. | They are very hungry.
Eva möchte Fisch, und Felix möchte Nudeln. | Eva wants fish, and Felix wants pasta.
Die Kellnerin bringt das Essen. | The waitress brings the food.
~Aber Eva bekommt die Nudeln, und Felix bekommt den Fisch. | But Eva gets the pasta, and Felix gets the fish.
„Entschuldigung, das ist falsch“, sagt Felix. | "Excuse me, this is wrong," says Felix.
Aber Eva isst schon. | But Eva is already eating.
„Die Nudeln sind sehr gut!“, sagt sie. | "The pasta is very good!" she says.
Da probiert Felix den Fisch. | So Felix tries the fish.
„Lecker!“, sagt er. | "Delicious!" he says.
~Nächste Woche kommen sie wieder. | Next week they come again.
„Bitte bringen Sie uns wieder alles falsch!“ | "Please bring us everything wrong again!"
? Was möchte Eva essen? | What does Eva want to eat? | fisch | Eva möchte Fisch essen. | Eva wants to eat fish. | 3
? Wer bringt das Essen? | Who brings the food? | kellnerin | Die Kellnerin bringt das Essen. | The waitress brings the food. | 4
? Was bekommt Eva? | What does Eva get? | nudeln | Eva bekommt die Nudeln. | Eva gets the pasta. | 5
? Wie ist der Fisch? | What is the fish like? | lecker/gut | Der Fisch ist lecker. | The fish is delicious. | 10
? Was isst du gern im Restaurant? | What do you like to eat at a restaurant? | * | Ich esse gern Pizza. | I like to eat pizza. | 0
! Ist Felix böse? | Is Felix angry? | Nein, er findet den Fisch lecker. | No, he finds the fish delicious.
! Was trinken Eva und Felix? | What do Eva and Felix drink? | Sie trinken Wasser und Saft. | They drink water and juice.
! Was macht die Kellnerin? | What does the waitress do? | Die Kellnerin lacht. Jetzt bringt sie immer alles falsch. | The waitress laughs. Now she always brings everything wrong.
+ Hunger | der Hunger | hunger
+ Fisch | der Fisch | fish
+ Nudeln | die Nudel | noodle, pasta
+ Kellnerin | die Kellnerin | waitress
+ bringt | bringen | to bring
+ probiert | probieren | to try
+ lecker | lecker | delicious
+ Woche | die Woche | week
% Wer sagt: „Das ist falsch“? | Felix | Eva | die Kellnerin | Who says: "This is wrong"?
% Was macht Eva? | Sie isst schon. | Sie geht nach Hause. | Sie kocht. | What does Eva do?
% Wann kommen sie wieder? | nächste Woche | morgen | nie | When do they come again?
= Felix möchte am Anfang Nudeln. | r | At first Felix wants pasta.
= Der Fisch ist schlecht. | f | The fish is bad.

# pflanze | A1 | Die kleine Pflanze | The little plant
Frau Lang hat eine kleine Pflanze. | Mrs Lang has a little plant.
Sie steht am Fenster in der Küche. | It stands at the window in the kitchen.
Frau Lang gibt ihr jeden Tag Wasser. | Mrs Lang gives it water every day.
Sie spricht auch mit der Pflanze. | She also talks to the plant.
~Aber die Pflanze wird nicht groß. | But the plant doesn't get big.
Frau Lang ist traurig und ruft ihren Enkel an. | Mrs Lang is sad and calls her grandson.
Der Enkel kommt und sieht die Pflanze. | The grandson comes and sees the plant.
Er lacht laut. | He laughs out loud.
„Oma, die Pflanze ist aus Plastik!“ | "Grandma, the plant is made of plastic!"
~„Dann braucht sie kein Wasser“, sagt Frau Lang. | "Then it doesn't need water," says Mrs Lang.
„Aber ich spreche weiter mit ihr.“ | "But I'll keep talking to it."
? Wo steht die Pflanze? | Where is the plant? | fenster/küche | Die Pflanze steht am Fenster in der Küche. | The plant is at the window in the kitchen. | 2
? Was gibt Frau Lang der Pflanze? | What does Mrs Lang give the plant? | wasser | Sie gibt der Pflanze Wasser. | She gives the plant water. | 3
? Wen ruft Frau Lang an? | Who does Mrs Lang call? | enkel | Sie ruft ihren Enkel an. | She calls her grandson. | 6
? Warum wird die Pflanze nicht groß? | Why doesn't the plant get big? | plastik | Die Pflanze ist aus Plastik. | The plant is made of plastic. | 9
? Hast du Pflanzen zu Hause? | Do you have plants at home? | * | Ja, ich habe drei Pflanzen. | Yes, I have three plants. | 0
! Was sagt Frau Lang zu der Pflanze? | What does Mrs Lang say to the plant? | Sie sagt jeden Morgen: Guten Morgen, meine Kleine! | Every morning she says: Good morning, my little one!
! Wie heißt der Enkel? | What is the grandson's name? | Der Enkel heißt Moritz. | The grandson's name is Moritz.
! Kauft sie eine neue Pflanze? | Does she buy a new plant? | Ja, der Enkel bringt ihr eine echte Pflanze. | Yes, the grandson brings her a real plant.
+ Pflanze | die Pflanze | plant
+ Fenster | das Fenster | window
+ Küche | die Küche | kitchen
+ gibt | geben | to give
+ spricht | sprechen | to speak
+ Enkel | der Enkel | grandson
+ braucht | brauchen | to need
+ weiter | weiter | on, further
% Was macht Frau Lang jeden Tag? | Sie gibt der Pflanze Wasser. | Sie kauft eine Pflanze. | Sie ruft den Enkel an. | What does Mrs Lang do every day?
% Was macht der Enkel? | Er lacht. | Er weint. | Er schläft. | What does the grandson do?
% Was braucht die Pflanze? | kein Wasser | viel Wasser | viel Sonne | What does the plant need?
= Die Pflanze ist aus Plastik. | r | The plant is made of plastic.
= Frau Lang spricht nicht mehr mit der Pflanze. | f | Mrs Lang doesn't talk to the plant any more.

# wohnung | A1 | Die neue Wohnung | The new flat
Samira hat eine neue Wohnung. | Samira has a new flat.
Die Wohnung ist ganz oben, im fünften Stock. | The flat is right at the top, on the fifth floor.
Es gibt keinen Aufzug. | There is no lift.
~Ihre Freunde tragen die Möbel nach oben. | Her friends carry the furniture upstairs.
Das Sofa ist sehr schwer. | The sofa is very heavy.
Nach zwei Stunden sind alle müde. | After two hours everyone is tired.
~Samira steht vor der Tür. | Samira stands in front of the door.
Aber der Schlüssel passt nicht. | But the key doesn't fit.
An der Tür steht ein Name: Familie Fischer. | There is a name on the door: the Fischer family.
„Oh nein“, sagt Samira. „Das ist das falsche Haus!“ | "Oh no," says Samira. "This is the wrong building!"
Familie Fischer öffnet die Tür und kocht Kaffee für alle. | The Fischer family opens the door and makes coffee for everyone.
? Was hat Samira? | What does Samira have? | wohnung | Samira hat eine neue Wohnung. | Samira has a new flat. | 1
? Was tragen die Freunde? | What do the friends carry? | möbel/sofa | Sie tragen die Möbel. | They carry the furniture. | 4
? Was ist sehr schwer? | What is very heavy? | sofa | Das Sofa ist sehr schwer. | The sofa is very heavy. | 5
? Warum passt der Schlüssel nicht? | Why doesn't the key fit? | falsch/falsche/falschen | Das ist das falsche Haus. | It is the wrong building. | 10
? Wo wohnst du? | Where do you live? | * | Ich wohne in einer Wohnung in Seoul. | I live in a flat in Seoul. | 0
! Wo ist das richtige Haus? | Where is the right building? | Das richtige Haus ist nebenan. | The right building is next door.
! Ist Familie Fischer nett? | Is the Fischer family nice? | Ja, sie sind sehr nett. Jetzt sind sie Freunde. | Yes, they are very nice. Now they are friends.
! Was machen die Freunde dann? | What do the friends do then? | Sie tragen das Sofa wieder nach unten. | They carry the sofa down again.
+ Wohnung | die Wohnung | flat
+ oben | oben | at the top, upstairs
+ Stock | der Stock | floor
+ Aufzug | der Aufzug | lift
+ tragen | tragen | to carry
+ Möbel | die Möbel | furniture
+ schwer | schwer | heavy
+ Tür | die Tür | door
% In welchem Stock ist die Wohnung? | im fünften Stock | im ersten Stock | im zweiten Stock | Which floor is the flat on?
% Wie sind alle nach zwei Stunden? | müde | laut | hungrig | How is everyone after two hours?
% Was macht Familie Fischer? | Sie kocht Kaffee. | Sie ruft die Polizei. | Sie kauft das Sofa. | What does the Fischer family do?
= Das Haus hat einen Aufzug. | f | The building has a lift.
= Der Name an der Tür ist Fischer. | r | The name on the door is Fischer.

# strand | A1 | Ein Tag am Meer | A day at the sea
Familie Roth fährt ans Meer. | The Roth family drives to the sea.
Im Auto singen alle laut. | In the car everyone sings loudly.
Nach drei Stunden sind sie am Strand. | After three hours they are at the beach.
Das Wasser ist kalt, aber die Sonne scheint. | The water is cold, but the sun is shining.
~Der Vater ist müde und schläft im Sand. | The father is tired and sleeps in the sand.
Die Kinder holen Sand und Wasser. | The children fetch sand and water.
Sie bauen ein großes Schloss. | They build a big castle.
Die Mutter macht viele Fotos. | The mother takes many photos.
~Da wacht der Vater auf. | Then the father wakes up.
Er möchte aufstehen, aber das geht nicht. | He wants to get up, but he can't.
Er ist im Schloss! | He is in the castle!
? Wohin fährt Familie Roth? | Where does the Roth family go? | meer/strand | Sie fahren ans Meer. | They go to the sea. | 1
? Wie ist das Wasser? | What is the water like? | kalt | Das Wasser ist kalt. | The water is cold. | 4
? Was bauen die Kinder? | What do the children build? | schloss/burg | Sie bauen ein großes Schloss. | They build a big castle. | 7
? Wo ist der Vater am Ende? | Where is the father in the end? | schloss/sand | Der Vater ist im Schloss. | The father is in the castle. | 11
? Was machst du gern am Meer? | What do you like to do at the sea? | * | Ich schwimme gern. | I like to swim. | 0
! Wie viele Kinder hat Familie Roth? | How many children does the Roth family have? | Sie haben drei Kinder. | They have three children.
! Ist der Vater böse? | Is the father angry? | Nein, er lacht. Er ist jetzt der König. | No, he laughs. He is the king now.
! Was machen sie dann? | What do they do then? | Dann essen alle ein Eis. | Then everyone eats an ice cream.
+ Meer | das Meer | sea
+ Auto | das Auto | car
+ Strand | der Strand | beach
+ scheint | scheinen | to shine
+ Sand | der Sand | sand
+ bauen | bauen | to build
+ Schloss | das Schloss | castle
+ aufstehen | aufstehen | to get up
% Was machen alle im Auto? | Sie singen. | Sie schlafen. | Sie essen. | What does everyone do in the car?
% Wer macht Fotos? | die Mutter | der Vater | die Kinder | Who takes photos?
% Warum kann der Vater nicht aufstehen? | Er ist im Schloss aus Sand. | Er ist krank. | Er schläft noch. | Why can't the father get up?
= Die Sonne scheint. | r | The sun is shining.
= Die Kinder bauen ein kleines Auto. | f | The children build a little car.

# kurs | A1 | Der Deutschkurs | The German course
Amir lernt Deutsch. | Amir is learning German.
Der Kurs beginnt um neun Uhr. | The course begins at nine o'clock.
Im Kurs sind zwölf Personen. | There are twelve people in the course.
Die Lehrerin fragt: „Woher kommst du, Amir?“ | The teacher asks: "Where do you come from, Amir?"
~Amir ist nervös. | Amir is nervous.
„Ich komme aus Montag!“, sagt er. | "I come from Monday!" he says.
Alle lachen, und Amir lacht auch. | Everyone laughs, and Amir laughs, too.
„Fehler sind gut“, sagt die Lehrerin. „So lernen wir.“ | "Mistakes are good," says the teacher. "That's how we learn."
~Dann möchte sie einen Satz auf Arabisch sagen. | Then she wants to say a sentence in Arabic.
Sie sagt: „Ich bin ein Tisch.“ | She says: "I am a table."
Jetzt lacht Amir sehr laut. | Now Amir laughs very loudly.
? Was lernt Amir? | What is Amir learning? | deutsch | Amir lernt Deutsch. | Amir is learning German. | 1
? Wann beginnt der Kurs? | When does the course begin? | neun | Der Kurs beginnt um neun Uhr. | The course begins at nine o'clock. | 2
? Was fragt die Lehrerin? | What does the teacher ask? | woher/kommst | Sie fragt: Woher kommst du? | She asks: Where do you come from? | 4
? Was sagt die Lehrerin über Fehler? | What does the teacher say about mistakes? | gut/lernen | Fehler sind gut. | Mistakes are good. | 8
? Warum lernst du Deutsch? | Why are you learning German? | * | Ich lerne Deutsch, weil es Spaß macht. | I'm learning German because it's fun. | 0
! Woher kommt Amir? | Where does Amir come from? | Amir kommt aus Ägypten. | Amir comes from Egypt.
! Spricht die Lehrerin Arabisch? | Does the teacher speak Arabic? | Nur ein bisschen. Sie lernt es jetzt von Amir. | Only a little. She is learning it from Amir now.
! Ist der Kurs schwer? | Is the course hard? | Ein bisschen, aber er macht Spaß. | A little, but it is fun.
+ lernt | lernen | to learn
+ Kurs | der Kurs | course
+ beginnt | beginnen | to begin
+ Lehrerin | die Lehrerin | teacher (woman)
+ woher | woher | where from
+ nervös | nervös | nervous
+ Fehler | der Fehler | mistake
+ Satz | der Satz | sentence
% Wie viele Personen sind im Kurs? | zwölf | neun | zwanzig | How many people are in the course?
% Wie ist Amir am Anfang? | nervös | müde | böse | How is Amir at the beginning?
% Was sagt die Lehrerin auf Arabisch? | „Ich bin ein Tisch.“ | „Ich komme aus Montag.“ | „Guten Morgen.“ | What does the teacher say in Arabic?
= Amir kommt aus Montag. | f | Amir comes from Monday.
= Am Ende lacht Amir laut. | r | In the end Amir laughs loudly.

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
  start: ['Jetzt sprechen wir zusammen!', "Now let's talk together!"],
  right: [['Sehr gut!', 'Very good!'], ['Klasse!', 'Great!'], ['Wunderbar!', 'Wonderful!'], ['Super!', 'Super!']],
  open: [['Gute Antwort!', 'Good answer!'], ['Das klingt gut!', 'That sounds good!']],
  again: ['Fast! Hör noch einmal zu.', 'Almost! Listen once more.'],
  tell: ['Kein Problem. Man kann sagen:', 'No problem. You can say:'],
  noidea: ['Das weiß ich leider nicht. Frag mich etwas anderes!', "I'm afraid I don't know that. Ask me something else!"],
  yours: ['Hast du noch Fragen an mich?', 'Do you have any more questions for me?'],
  end: ['Gut gemacht! Weiter so!', 'Well done! Keep it up!'],
};

const STORIES = STORY_TEXT.trim().split(/\n(?=# )/).map(block => {
  const cut = l => l.split('|').map(x => x.trim());
  const [head, ...rows] = block.trim().split('\n');
  const [id, level, title, en, talk] = cut(head.slice(1));
  const st = { id, level, title, en, talk: !!talk, s: [], q: [], ask: [], neu: [], mc: [], rf: [] };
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
