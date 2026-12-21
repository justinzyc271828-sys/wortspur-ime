// Optional editorial step. Read the public LanguageTool resource through Morfologik.
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.zip.GZIPOutputStream;
import morfologik.stemming.Dictionary;
import morfologik.stemming.DictionaryLookup;
class ExportGermanForms {
    public static void main(String[] args) throws Exception {
        var url=ExportGermanForms.class.getResource("/org/languagetool/resource/de/german.dict");
        var dictionary=new DictionaryLookup(Dictionary.read(url));
        int rows=0;
        try(var out=new BufferedWriter(new OutputStreamWriter(new GZIPOutputStream(
                new FileOutputStream("build/dictionaries/pos/analyses.tsv.gz")),StandardCharsets.UTF_8))){
            for(var entry:dictionary){
                if(entry.getWord()==null||entry.getStem()==null||entry.getTag()==null)continue;
                out.append(entry.getWord()).append('\t').append(entry.getStem()).append('\t').append(entry.getTag()).append('\n');
                rows++;
            }
        }
        System.out.println("Exported "+rows+" forms and grammatical analyses");
    }
}
